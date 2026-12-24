const storageKey = "task-management-app";
const priorities = ["high", "medium", "low"];
let allProjects = [];
let activeProject = null;
let ticketId = 1;

// create
function createProject(name) {
    let newProject = {
        name,
        tickites: []
    };

    allProjects.push(newProject);
    return newProject;
}

function validateInput(name, excludedProject = null) {
    if (name.length < 3 || name.length > 30) {
        return "Project name must be 3–30 characters.";
    }
    const duplicate = allProjects.some((project) =>
        project !== excludedProject && project.name.toLowerCase() === name.toLowerCase()
    );
    return duplicate ? "A project with this name already exists." : "";
}

function saveProjects() {
    try {
        localStorage.setItem(storageKey, JSON.stringify({ allProjects, ticketId }));
        storageError.hidden = true;
    } catch {
        storageError.textContent = "Your changes could not be saved to this browser.";
        storageError.hidden = false;
    }
}

function restoreProjects() {
    try {
        const saved = JSON.parse(localStorage.getItem(storageKey));
        if (!saved) return;
        allProjects = saved.allProjects;
        // Keep the stored counter, even if the highest-numbered ticket was deleted.
        ticketId = saved.ticketId;
        for (const project of allProjects) {
            for (const ticket of project.tickites) {
                ticketId = Math.max(ticketId, ticket.id + 1);
            }
        }
    } catch {
        allProjects = [];
        ticketId = 1;
        storageError.textContent = "Previously saved projects could not be loaded.";
        storageError.hidden = false;
    }
}

// dom
let projectList = document.querySelector(".projects");
let projectNameInput = document.querySelector(".project-name");
const projectForm = document.querySelector(".project-form");
const projectError = document.querySelector(".project-error");
const ticketError = document.querySelector(".ticket-error");
const search = document.querySelector(".ticket-search");
const filter = document.querySelector(".priority-filter");
const completionSummary = document.querySelector(".completion-summary");
const renameBtn = document.querySelector(".rename-project");
const deleteProjectBtn = document.querySelector(".delete-project");
const renameDialog = document.querySelector(".rename-dialog");
const renameForm = document.querySelector(".rename-form");
const renameInput = document.querySelector("#new-name");
const renameError = document.querySelector(".rename-error");
const storageError = document.querySelector(".storage-error");
const modalHeading = document.querySelector("#modal-heading");
let editingTicket = null;
let activeProjectName = document.querySelector(".active-project-name");
let ticketList = document.querySelector(".tickets");
let ticketCount = document.querySelector(".ticket-count");
let emptyState = document.querySelector(".empty-state");

let createTicketModalFlag = false;
let createTicketModal = document.querySelector(".create-ticket-modal");
let closeModalBtn = document.querySelector(".close-modal-btn");
let openModalBtn = document.querySelector(".open-modal-btn");
let ticketInfo = document.querySelector(".ticket-input-form");
let createTicketBtn = document.querySelector(".create-ticket");

// create a project node
function createProjectNode(name) {
    let projectNode = document.createElement("li");
    let projectButton = document.createElement("button");
    projectButton.type = "button";
    projectButton.innerText = name;
    projectButton.setAttribute("aria-pressed", "false");
    projectNode.appendChild(projectButton);
    return projectNode;
}

// render projects
function renderProjects() {
    projectList.replaceChildren();
    for (const project of allProjects) {
        const projectNode = createProjectNode(project.name);
        const button = projectNode.querySelector("button");
        const selected = project === activeProject;
        projectNode.classList.toggle("active-project", selected);
        button.setAttribute("aria-pressed", String(selected));
        button.addEventListener("click", () => selectProject(project));
        projectList.append(projectNode);
    }
}

projectForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = projectNameInput.value.trim();
    projectError.textContent = validateInput(name);
    if (projectError.textContent) return;

    createProject(name);
    saveProjects();
    renderProjects();
    projectForm.reset();
});

function selectProject(project) {
    if (activeProject !== project) {
        search.value = "";
        filter.value = "all";
    }
    activeProject = project;
    renderWorkspace();
}

function renderWorkspace() {
    activeProjectName.textContent = activeProject?.name ?? "Select a project";
    for (const control of [openModalBtn, search, filter, renameBtn, deleteProjectBtn]) {
        control.disabled = activeProject === null;
    }
    renderProjects();
    renderTickets();
}

renameBtn.addEventListener("click", () => {
    if (!activeProject) return;
    renameInput.value = activeProject.name;
    renameError.textContent = "";
    renameDialog.showModal();
    renameInput.select();
});

document.querySelector(".cancel-rename").addEventListener("click", () => renameDialog.close());

renameForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!activeProject) return;
    const name = renameInput.value.trim();
    renameError.textContent = validateInput(name, activeProject);
    if (renameError.textContent) return;

    activeProject.name = name;
    saveProjects();
    renameDialog.close();
    renderWorkspace();
});

deleteProjectBtn.addEventListener("click", () => {
    if (!activeProject || !confirm(`Delete "${activeProject.name}" and all its tickets?`)) return;
    allProjects = allProjects.filter((project) => project !== activeProject);
    saveProjects();
    selectProject(null);
    projectNameInput.focus();
});

search.addEventListener("input", renderTickets);
filter.addEventListener("change", renderTickets);

// open and close modal
function openModal(ticket = null) {
    if (activeProject === null) return;
    editingTicket = ticket;
    if (ticket) {
        modalHeading.textContent = "Edit ticket";
        createTicketBtn.textContent = "Save changes";
        ticketInfo.elements.title.value = ticket.title;
        ticketInfo.elements.description.value = ticket.description;
        ticketInfo.elements.priority.value = ticket.priority;
    }
    createTicketModal.classList.remove("close-modal");
    createTicketModalFlag = true;
    ticketInfo.querySelector("[name='title']").focus();
}

function closeModal() {
    createTicketModal.classList.add("close-modal");
    createTicketModalFlag = false;
    ticketInfo.reset();
    editingTicket = null;
    ticketError.textContent = "";
    modalHeading.textContent = "Create ticket";
    createTicketBtn.textContent = "Create ticket";
    openModalBtn.focus();
}

openModalBtn.addEventListener("click", () => {
    openModal();
});

closeModalBtn.addEventListener("click", () => {
    closeModal();
});

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && createTicketModalFlag) {
        closeModal();
    }
});

// create ticket inside active project
function createTicket(ticketData) {
    if (activeProject === null) return;

    let newTicket = {
        id: ticketId,
        title: ticketData.title,
        description: ticketData.description,
        priority: ticketData.priority,
        completed: false
    };

    ticketId++;
    activeProject.tickites.push(newTicket);
}

function validateTicket({ title, description, priority }) {
    if (!activeProject) return "Select a project first.";
    if (title.length < 3 || title.length > 60) return "Title must be 3–60 characters.";
    if (description.length < 5 || description.length > 300) {
        return "Description must be 5–300 characters.";
    }
    if (!priorities.includes(priority)) return "Select High, Medium or Low priority.";
    return "";
}

ticketInfo.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(ticketInfo);
    const ticketData = {
        title: formData.get("title").trim(),
        description: formData.get("description").trim(),
        priority: formData.get("priority")
    };
    ticketError.textContent = validateTicket(ticketData);
    if (ticketError.textContent) return;

    if (editingTicket) {
        Object.assign(editingTicket, ticketData);
    } else {
        createTicket(ticketData);
    }
    saveProjects();
    renderTickets();
    closeModal();
});

// create a ticket node
function createTicketNode(ticket) {
    let ticketNode = document.createElement("div");
    ticketNode.classList.add("ticket-card", "priority-" + ticket.priority);

    // Only static HTML here. Add user input using innerText.
    ticketNode.innerHTML = `
        <div class="ticket-header">
            <span class="ticket-id"></span>
            <span class="ticket-priority"></span>
        </div>
        <h3 class="ticket-title"></h3>
        <p class="ticket-description"></p>
        <label class="ticket-status"><input type="checkbox" /><span></span></label>
        <div class="ticket-actions">
            <button class="edit-ticket-btn secondary-btn" type="button">Edit</button>
            <button class="delete-ticket-btn" type="button">Delete</button>
        </div>
    `;

    ticketNode.querySelector(".ticket-id").innerText = "Ticket #" + ticket.id;
    ticketNode.querySelector(".ticket-title").innerText = ticket.title;
    ticketNode.querySelector(".ticket-description").innerText = ticket.description;
    ticketNode.querySelector(".ticket-priority").innerText = ticket.priority;

    ticketNode.classList.toggle("completed", Boolean(ticket.completed));
    const status = ticketNode.querySelector(".ticket-status input");
    const statusText = ticketNode.querySelector(".ticket-status span");
    status.checked = Boolean(ticket.completed);
    statusText.textContent = status.checked ? "Completed" : "Pending";
    status.setAttribute("aria-label", "Completed: " + ticket.title);
    status.addEventListener("change", () => {
        ticket.completed = status.checked;
        statusText.textContent = status.checked ? "Completed" : "Pending";
        ticketNode.classList.toggle("completed", status.checked);
        renderCompletion();
        saveProjects();
    });

    let editTicketBtn = ticketNode.querySelector(".edit-ticket-btn");
    let deleteTicketBtn = ticketNode.querySelector(".delete-ticket-btn");

    editTicketBtn.addEventListener("click", () => {
        editTicket(ticket.id);
    });

    deleteTicketBtn.addEventListener("click", () => {
        deleteTicket(ticket.id);
    });

    return ticketNode;
}

function renderCompletion() {
    if (!activeProject) {
        completionSummary.textContent = "";
        return;
    }
    const tickets = activeProject.tickites;
    const completed = tickets.filter((ticket) => ticket.completed).length;
    completionSummary.textContent = `${completed} of ${tickets.length} tickets completed`;
}

// Render the active project's tickets without changing its stored list.
function renderTickets() {
    ticketList.replaceChildren();
    emptyState.hidden = false;
    renderCompletion();
    if (activeProject === null) {
        ticketCount.textContent = "No active project";
        emptyState.textContent = "Create or select a project to view its tickets.";
        return;
    }

    const query = search.value.trim().toLowerCase();
    const tickets = activeProject.tickites;
    const visibleTickets = tickets.filter((ticket) =>
        (filter.value === "all" || ticket.priority === filter.value) &&
        (ticket.title.toLowerCase().includes(query) || ticket.description.toLowerCase().includes(query))
    );

    ticketCount.textContent = `Showing ${visibleTickets.length} of ${tickets.length} tickets`;
    emptyState.hidden = visibleTickets.length > 0;
    if (tickets.length === 0) {
        emptyState.textContent = "No tickets in this project. Create your first ticket!";
    } else if (query) {
        emptyState.textContent = "No matching tickets found";
    } else {
        emptyState.textContent = "No tickets match the selected priority.";
    }
    visibleTickets.forEach((ticket) => ticketList.append(createTicketNode(ticket)));
}

function editTicket(id) {
    const ticket = activeProject?.tickites.find((item) => item.id === id);
    if (ticket) openModal(ticket);
}

function deleteTicket(id) {
    const ticket = activeProject?.tickites.find((item) => item.id === id);
    if (!ticket || !confirm(`Delete ticket "${ticket.title}"?`)) return;
    activeProject.tickites = activeProject.tickites.filter((item) => item.id !== id);
    saveProjects();
    renderTickets();
}

restoreProjects();
renderWorkspace();
