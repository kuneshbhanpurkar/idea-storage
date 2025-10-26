// LocalStorage Keys
const LS_PROJECTS_KEY = 'my_futuristic_projects_v2';
const LS_THEME_KEY = 'my_preferred_theme';

// UI Element References
const projectsGrid = document.getElementById('projectsGrid');
const searchInput = document.getElementById('searchInput');
const noResults = document.getElementById('noResults');
const tagFilterBar = document.getElementById('tagFilterBar'); // Container for tag bar
const viewModalOverlay = document.getElementById('viewModalOverlay');
const addModalOverlay = document.getElementById('addModalOverlay');
const addIdeaBtn = document.getElementById('addIdeaBtn');
const addProjectForm = document.getElementById('addProjectForm');
const themeToggleBtn = document.getElementById('themeToggleBtn');

// Form Inputs
const titleInput = document.getElementById('titleInput');
const shortInput = document.getElementById('shortInput');
const imageInput = document.getElementById('imageInput');
const tagsInput = document.getElementById('tagsInput');
// NEW: Structured description inputs
const goalsInput = document.getElementById('goalsInput');
const featuresInput = document.getElementById('featuresInput');
const notesInput = document.getElementById('notesInput');

let activeTag = null; // To keep track of the currently selected tag for filtering

// DATA STORAGE
const loadProjects = () => JSON.parse(localStorage.getItem(LS_PROJECTS_KEY)) || [];
const saveProjects = (projects) => localStorage.setItem(LS_PROJECTS_KEY, JSON.stringify(projects));

// THEME
const applyTheme = (theme) => {
  if (theme === 'light') { document.body.classList.add('light-theme'); themeToggleBtn.textContent = '🌙'; } 
  else { document.body.classList.remove('light-theme'); themeToggleBtn.textContent = '☀️'; }
};
const toggleTheme = () => {
  const newTheme = document.body.classList.contains('light-theme') ? 'dark' : 'light';
  localStorage.setItem(LS_THEME_KEY, newTheme);
  applyTheme(newTheme);
};
// Initial theme setup
applyTheme(localStorage.getItem(LS_THEME_KEY) || 'dark');

// --- RENDER FUNCTIONS ---

// UPDATED: Renders the filterable tags with "Show All" and a scroll container
const renderTags = () => {
  const projects = loadProjects();
  const allTags = new Set(projects.flatMap(p => p.tags || []));
  
  tagFilterBar.innerHTML = ''; // Clear existing tags
  
  // 1. Add a "Show All" button
  const allBtn = document.createElement('button');
  allBtn.className = 'tag-chip';
  allBtn.textContent = 'Show All';
  if (activeTag === null) allBtn.classList.add('active');
  allBtn.addEventListener('click', () => {
    activeTag = null;
    renderAll();
  });
  tagFilterBar.appendChild(allBtn);

  // 2. Create the scrolling container
  const scrollContainer = document.createElement('div');
  scrollContainer.className = 'tags-scroll-container';

  // 3. Add all other tags to the scrolling container
  allTags.forEach(tag => {
    const tagChip = document.createElement('button');
    tagChip.className = 'tag-chip';
    tagChip.textContent = tag;
    if (tag === activeTag) tagChip.classList.add('active');
    tagChip.addEventListener('click', () => {
      activeTag = tag;
      renderAll();
    });
    scrollContainer.appendChild(tagChip);
  });
  
  tagFilterBar.appendChild(scrollContainer);
};

const createCard = (project) => {
  const card = document.createElement('div');
  card.className = 'card';
  const imageHtml = project.image ? `<img src="${project.image}" alt="${project.title}">` : '';
  
  let tagsHtml = '';
  if (project.tags && project.tags.length > 0) {
    tagsHtml = `<div class="card-tags">${project.tags.map(tag => `<button class="tag-chip">${tag}</button>`).join('')}</div>`;
  }

  card.innerHTML = `
    ${imageHtml}
    <div>
      <h3 class="title">${project.title}</h3>
      <p class="desc">${project.shortDescription || ''}</p>
      ${tagsHtml}
    </div>
    <div class="card-actions">
      <button class="btn view-btn">View Details</button>
    </div>
  `;
  card.querySelector('.view-btn').addEventListener('click', () => openViewModal(project));
  
  card.querySelectorAll('.card-tags .tag-chip').forEach(chip => {
    chip.addEventListener('click', (e) => {
      e.stopPropagation(); // Prevents modal from opening
      activeTag = chip.textContent;
      renderAll();
    });
  });

  return card;
};

const renderProjects = () => {
  const projects = loadProjects();
  const query = searchInput.value.trim().toLowerCase();
  
  const filtered = projects.filter(p => {
    const searchMatch = p.title.toLowerCase().includes(query) || (p.shortDescription || '').toLowerCase().includes(query);
    const tagMatch = activeTag ? (p.tags || []).includes(activeTag) : true;
    return searchMatch && tagMatch;
  });

  projectsGrid.innerHTML = '';
  noResults.style.display = filtered.length === 0 ? 'block' : 'none';
  filtered.forEach(p => projectsGrid.appendChild(createCard(p)));
};

// A single function to re-render both tags and projects
const renderAll = () => {
  renderTags();
  renderProjects();
};

// --- MODAL FUNCTIONS ---

// Helper function to sanitize text for HTML display
const sanitize = (text) => {
  const element = document.createElement('div');
  element.innerText = text;
  return element.innerHTML;
};

// UPDATED: Builds the structured view modal
const openViewModal = (project) => {
  viewModalOverlay.style.display = 'flex';
  const imageHtml = project.image ? `<img src="${project.image}" alt="${project.title}">` : '';
  
  let modalDetailsHtml = '';
  
  // This handles OLD data structure (single fullDescription)
  if (project.fullDescription) {
    modalDetailsHtml = `<div class="modal-desc">${sanitize(project.fullDescription)}</div>`;
  } 
  // This handles the NEW structured data
  else {
    let featuresHtml = '';
    if (project.features) {
      const featuresList = project.features.split('\n').filter(f => f.trim() !== '');
      if (featuresList.length > 0) {
        featuresHtml = '<ul>' + featuresList.map(f => `<li>${sanitize(f.replace(/^- /, ''))}</li>`).join('') + '</ul>';
      }
    }
    
    // Sanitize and format goals and notes (preserving line breaks)
    const goalsText = sanitize(project.goals || '').replace(/\n/g, '<br>');
    const notesText = sanitize(project.notes || '').replace(/\n/g, '<br>');

    modalDetailsHtml = `
      <div class="modal-details">
        ${goalsText ? `<h3>Project Goals</h3><p>${goalsText}</p>` : ''}
        ${featuresHtml ? `<h3>Key Features</h3>${featuresHtml}` : ''}
        ${notesText ? `<h3>Notes</h3><p>${notesText}</p>` : ''}
        ${!goalsText && !featuresHtml && !notesText ? '<p>No detailed description provided.</p>' : ''}
      </div>
    `;
  }

  viewModalOverlay.innerHTML = `
    <div class="modal">
      <div class="modal-header"><h3 class="modal-title">${sanitize(project.title)}</h3><button class="btn" id="viewModalCloseBtn">✕</button></div>
      <div class="modal-body">
        ${imageHtml}
        ${modalDetailsHtml}
      </div>
      <div class="modal-footer"><button class="btn primary" id="deleteProjectBtn">Delete Idea</button></div>
    </div>`;
    
  document.getElementById('viewModalCloseBtn').onclick = () => viewModalOverlay.style.display = 'none';
  document.getElementById('deleteProjectBtn').onclick = () => {
    if (confirm('Are you sure?')) { deleteProject(project.id); viewModalOverlay.style.display = 'none'; }
  };
};

const openAddModal = () => addModalOverlay.style.display = 'flex';
const closeAddModal = () => { addProjectForm.reset(); addModalOverlay.style.display = 'none'; };

// --- CORE ACTIONS ---

// UPDATED: Handles saving the new structured data
const addProject = (e) => {
  e.preventDefault();
  const tags = tagsInput.value.split(',').map(tag => tag.trim()).filter(tag => tag);

  const newProject = {
    id: 'proj_' + Date.now(),
    title: titleInput.value.trim(),
    shortDescription: shortInput.value.trim(),
    image: imageInput.value.trim(),
    tags: tags,
    // NEW: Save structured data
    goals: goalsInput.value.trim(),
    features: featuresInput.value.trim(),
    notes: notesInput.value.trim()
  };
  
  const projects = loadProjects();
  projects.unshift(newProject);
  saveProjects(projects);
  renderAll();
  closeAddModal();
};

const deleteProject = (id) => {
  let projects = loadProjects();
  projects = projects.filter(p => p.id !== id);
  saveProjects(projects);
  renderAll();
};

// --- EVENT LISTENERS ---
document.addEventListener('DOMContentLoaded', renderAll);
searchInput.addEventListener('input', renderProjects); // Search doesn't need to re-render tags
themeToggleBtn.addEventListener('click', toggleTheme);
addIdeaBtn.addEventListener('click', openAddModal);
addProjectForm.addEventListener('submit', addProject);
document.getElementById('addModalCloseBtn').onclick = closeAddModal;
document.getElementById('addModalCancelBtn').onclick = closeAddModal;

// Modal closing handlers
viewModalOverlay.onclick = (e) => { if (e.target === viewModalOverlay) viewModalOverlay.style.display = 'none'; };
addModalOverlay.onclick = (e) => { if (e.target === addModalOverlay) closeAddModal(); };