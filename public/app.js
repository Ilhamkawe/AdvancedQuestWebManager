// API Base URL
const API_BASE = '/api';

// Load quests on page load
document.addEventListener('DOMContentLoaded', () => {
    loadQuests();
    loadStats();
});

// Load all quests
async function loadQuests() {
    try {
        const response = await fetch(`${API_BASE}/quests`);
        const result = await response.json();
        
        if (result.success) {
            displayQuests(result.data);
        } else {
            showError('Failed to load quests: ' + result.error);
        }
    } catch (error) {
        showError('Error loading quests: ' + error.message);
    }
}

// Display quests
function displayQuests(quests) {
    const questList = document.getElementById('questList');
    
    if (quests.length === 0) {
        questList.innerHTML = '<div class="loading">No quests found. Click "Add Quest" to create one.</div>';
        return;
    }
    
    questList.innerHTML = quests.map(quest => createQuestCard(quest)).join('');
}

// Create quest card HTML
function createQuestCard(quest) {
    const typeNames = {
        0: 'Repeatable',
        1: 'Daily',
        2: 'Weekly',
        3: 'Monthly'
    };
    
    const typeColors = {
        0: 'badge-repeatable',
        1: 'badge-daily',
        2: 'badge-weekly',
        3: 'badge-monthly'
    };
    
    const tierBadges = {
        0: '',
        1: '<span class="badge badge-daily">[Tier I]</span>',
        2: '<span class="badge badge-weekly">[Tier II]</span>',
        3: '<span class="badge badge-monthly">[Tier III]</span>',
        4: '<span class="badge badge-repeatable">[Tier IV]</span>',
        5: '<span class="badge" style="background: #dc3545; color: white;">[Tier V]</span>'
    };
    
    let objectives = [];
    let rewards = [];
    
    try {
        objectives = JSON.parse(quest.Objectives || '[]');
        rewards = JSON.parse(quest.Rewards || '[]');
    } catch (e) {
        console.error('Error parsing JSON:', e);
    }
    
    let tags = [];
    try {
        tags = JSON.parse(quest.Tags || '[]');
    } catch (e) {
        tags = quest.Tags ? quest.Tags.split(',') : [];
    }
    
    return `
        <div class="quest-card" data-quest-id="${quest.Id}">
            <div class="quest-header">
                <div class="quest-title">
                    <h3>${escapeHtml(quest.DisplayName)} ${tierBadges[quest.RequiredFactionTier || 0] || ''}</h3>
                    <div class="quest-id">ID: ${escapeHtml(quest.Id)}</div>
                </div>
                <div class="quest-badges">
                    <span class="badge ${typeColors[quest.Type]}">${typeNames[quest.Type]}</span>
                    <span class="badge ${quest.Enabled ? 'badge-enabled' : 'badge-disabled'}">
                        ${quest.Enabled ? 'Enabled' : 'Disabled'}
                    </span>
                    ${(quest.RequiredFactionTier || 0) > 0 ? `<span class="badge" style="background: #667eea; color: white;">Faction Quest</span>` : ''}
                </div>
            </div>
            
            <div class="quest-info">
                <div class="info-item">
                    <div class="info-label">Description</div>
                    <div class="info-value">${escapeHtml(quest.Description || 'N/A')}</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Reward</div>
                    <div class="info-value">${escapeHtml(quest.Reward || 'N/A')}</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Objectives</div>
                    <div class="info-value">${objectives.length} objective(s)</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Rewards</div>
                    <div class="info-value">${rewards.length} reward(s)</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Cooldown</div>
                    <div class="info-value">${quest.CooldownMinutes || 0} minutes</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Max Completions</div>
                    <div class="info-value">${quest.MaxCompletionsPerWindow || 1}</div>
                </div>
                ${(quest.RequiredFactionTier || 0) > 0 ? `
                <div class="info-item">
                    <div class="info-label">Required Faction Tier</div>
                    <div class="info-value">Tier ${quest.RequiredFactionTier}</div>
                </div>
                ` : ''}
            </div>
            
            ${tags.length > 0 ? `
                <div style="margin-bottom: 15px;">
                    <strong>Tags:</strong> ${tags.map(t => `<span class="badge badge-daily">${escapeHtml(t)}</span>`).join(' ')}
                </div>
            ` : ''}
            
            <div class="quest-actions">
                <button class="btn btn-primary" onclick="editQuest('${quest.Id}')">✏️ Edit</button>
                <button class="btn btn-secondary" onclick="toggleQuest('${quest.Id}', ${!quest.Enabled})">
                    ${quest.Enabled ? '⏸️ Disable' : '▶️ Enable'}
                </button>
                <button class="btn btn-danger" onclick="deleteQuest('${quest.Id}')">🗑️ Delete</button>
            </div>
        </div>
    `;
}

// Objectives and Rewards form management
let objectiveCounter = 0;
let rewardCounter = 0;

// Show add quest modal
function showAddQuestModal() {
    document.getElementById('modalTitle').textContent = 'Add New Quest';
    document.getElementById('questForm').reset();
    document.getElementById('questId').disabled = false;
    document.getElementById('questModal').style.display = 'block';
    
    // Set default values
    document.getElementById('questType').value = '1';
    document.getElementById('orderIndex').value = '0';
    document.getElementById('cooldownMinutes').value = '0';
    document.getElementById('maxCompletions').value = '1';
    document.getElementById('enabled').checked = true;
    document.getElementById('requiredFactionTier').value = '0';
    
    // Reset form builders
    objectiveCounter = 0;
    rewardCounter = 0;
    document.getElementById('objectivesFormContainer').innerHTML = '';
    document.getElementById('rewardsFormContainer').innerHTML = '';
    document.getElementById('objectivesJsonPreview').style.display = 'none';
    document.getElementById('rewardsJsonPreview').style.display = 'none';
    
    // Add one default objective and reward
    addObjective();
    addReward();
}

// Edit quest
async function editQuest(questId) {
    try {
        const response = await fetch(`${API_BASE}/quests/${questId}`);
        const result = await response.json();
        
        if (result.success) {
            const quest = result.data;
            populateQuestForm(quest);
            document.getElementById('modalTitle').textContent = 'Edit Quest';
            document.getElementById('questId').disabled = true;
            document.getElementById('questModal').style.display = 'block';
        } else {
            showError('Failed to load quest: ' + result.error);
        }
    } catch (error) {
        showError('Error loading quest: ' + error.message);
    }
}

// Populate form with quest data
function populateQuestForm(quest) {
    document.getElementById('questId').value = quest.Id;
    document.getElementById('displayName').value = quest.DisplayName || '';
    document.getElementById('questType').value = quest.Type;
    document.getElementById('description').value = quest.Description || '';
    document.getElementById('reward').value = quest.Reward || '';
    document.getElementById('cooldownMinutes').value = quest.CooldownMinutes || 0;
    document.getElementById('maxCompletions').value = quest.MaxCompletionsPerWindow || 1;
    document.getElementById('orderIndex').value = quest.OrderIndex || 0;
    document.getElementById('enabled').checked = quest.Enabled !== 0 && quest.Enabled !== false;
    document.getElementById('requiredFactionTier').value = quest.RequiredFactionTier || 0;
    
    // Parse and populate Objectives form
    try {
        const objectives = JSON.parse(quest.Objectives || '[]');
        objectiveCounter = 0;
        document.getElementById('objectivesFormContainer').innerHTML = '';
        objectives.forEach((obj, index) => {
            addObjectiveForm(obj, index);
        });
        updateJsonPreview('objectives');
    } catch (e) {
        console.error('Error parsing objectives:', e);
        document.getElementById('objectivesFormContainer').innerHTML = '';
        objectiveCounter = 0;
        updateJsonPreview('objectives');
    }
    
    // Parse and populate Rewards form
    try {
        const rewards = JSON.parse(quest.Rewards || '[]');
        rewardCounter = 0;
        document.getElementById('rewardsFormContainer').innerHTML = '';
        rewards.forEach((reward, index) => {
            addRewardForm(reward, rewardCounter++);
        });
        updateJsonPreview('rewards');
    } catch (e) {
        console.error('Error parsing rewards:', e);
        document.getElementById('rewardsFormContainer').innerHTML = '';
        rewardCounter = 0;
        updateJsonPreview('rewards');
    }
    
    try {
        const tags = JSON.parse(quest.Tags || '[]');
        document.getElementById('tags').value = tags.join(', ');
    } catch (e) {
        document.getElementById('tags').value = quest.Tags || '';
    }
}

// Save quest
async function saveQuest(event) {
    event.preventDefault();
    
    try {
        const questId = document.getElementById('questId').value;
        const isEdit = document.getElementById('questId').disabled;
        
        // Get objectives from form
        let objectives = [];
        const objectiveItems = document.querySelectorAll('#objectivesFormContainer .form-builder-item');
        objectiveItems.forEach(item => {
            const objData = {};
            const fields = item.querySelectorAll('.objective-field');
            fields.forEach(field => {
                const fieldName = field.dataset.field;
                if (field.type === 'checkbox') {
                    objData[fieldName] = field.checked;
                } else if (field.type === 'number') {
                    objData[fieldName] = parseInt(field.value) || 0;
                } else {
                    objData[fieldName] = field.value || '';
                }
            });
            objectives.push(objData);
        });
        
        // Get rewards from form
        let rewards = [];
        const rewardItems = document.querySelectorAll('#rewardsFormContainer .form-builder-item');
        rewardItems.forEach(item => {
            const rewardData = {};
            const fields = item.querySelectorAll('.reward-field');
            fields.forEach(field => {
                const fieldName = field.dataset.field;
                if (field.type === 'checkbox') {
                    rewardData[fieldName] = field.checked;
                } else if (field.type === 'number') {
                    rewardData[fieldName] = parseInt(field.value) || 0;
                } else {
                    rewardData[fieldName] = field.value || '';
                }
            });
            rewards.push(rewardData);
        });
        
        // Parse tags
        const tagsInput = document.getElementById('tags').value.trim();
        const tags = tagsInput ? tagsInput.split(',').map(t => t.trim()).filter(t => t) : [];
        
        const questData = {
            Id: questId,
            DisplayName: document.getElementById('displayName').value,
            Type: parseInt(document.getElementById('questType').value),
            Description: document.getElementById('description').value,
            Reward: document.getElementById('reward').value,
            CooldownMinutes: parseInt(document.getElementById('cooldownMinutes').value) || 0,
            MaxCompletionsPerWindow: parseInt(document.getElementById('maxCompletions').value) || 1,
            Enabled: document.getElementById('enabled').checked,
            Objectives: objectives,
            Rewards: rewards,
            OrderIndex: parseInt(document.getElementById('orderIndex').value) || 0,
            Tags: tags,
            RequiredFactionTier: parseInt(document.getElementById('requiredFactionTier').value) || 0
        };
        
        // Validate objectives and rewards
        if (objectives.length === 0) {
            showError('At least one objective is required');
            return;
        }
        
        if (rewards.length === 0) {
            showError('At least one reward is required');
            return;
        }
        
        const url = isEdit ? `${API_BASE}/quests/${questId}` : `${API_BASE}/quests`;
        const method = isEdit ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(questData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            closeQuestModal();
            loadQuests();
            loadStats();
            showSuccess('Quest saved successfully!');
        } else {
            showError('Failed to save quest: ' + result.error);
        }
    } catch (error) {
        showError('Error saving quest: ' + error.message);
    }
}

// Delete quest
async function deleteQuest(questId) {
    if (!confirm(`Are you sure you want to delete quest "${questId}"?`)) {
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/quests/${questId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.success) {
            loadQuests();
            loadStats();
            showSuccess('Quest deleted successfully!');
        } else {
            showError('Failed to delete quest: ' + result.error);
        }
    } catch (error) {
        showError('Error deleting quest: ' + error.message);
    }
}

// Toggle quest enabled status
async function toggleQuest(questId, enabled) {
    try {
        const response = await fetch(`${API_BASE}/quests/${questId}/toggle`, {
            method: 'PATCH'
        });
        
        const result = await response.json();
        
        if (result.success) {
            loadQuests();
            loadStats();
            showSuccess(`Quest ${enabled ? 'enabled' : 'disabled'} successfully!`);
        } else {
            showError('Failed to toggle quest: ' + result.error);
        }
    } catch (error) {
        showError('Error toggling quest: ' + error.message);
    }
}

// Load statistics
async function loadStats() {
    try {
        const response = await fetch(`${API_BASE}/stats`);
        const result = await response.json();
        
        if (result.success) {
            const stats = result.data;
            const typeNames = { 0: 'Repeatable', 1: 'Daily', 2: 'Weekly', 3: 'Monthly' };
            
            let byTypeHtml = '';
            if (stats.byType && stats.byType.length > 0) {
                byTypeHtml = stats.byType.map(t => 
                    `<span>${typeNames[t.Type] || 'Unknown'}: ${t.count}</span>`
                ).join('');
            }
            
            document.getElementById('statsBar').innerHTML = `
                <span>Total: ${stats.total}</span>
                <span>Enabled: ${stats.enabled}</span>
                <span>Disabled: ${stats.disabled}</span>
                ${byTypeHtml}
            `;
        }
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Filter quests
function filterQuests() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const questCards = document.querySelectorAll('.quest-card');
    
    questCards.forEach(card => {
        const text = card.textContent.toLowerCase();
        card.style.display = text.includes(searchTerm) ? 'block' : 'none';
    });
}

// Close quest modal
function closeQuestModal() {
    document.getElementById('questModal').style.display = 'none';
    // Reset form builders
    objectiveCounter = 0;
    rewardCounter = 0;
    document.getElementById('objectivesFormContainer').innerHTML = '';
    document.getElementById('rewardsFormContainer').innerHTML = '';
    document.getElementById('objectivesJsonPreview').style.display = 'none';
    document.getElementById('rewardsJsonPreview').style.display = 'none';
}

// Helper modals
function showObjectiveHelper() {
    document.getElementById('helperTitle').textContent = 'Objective Helper';
    document.getElementById('helperContent').innerHTML = `
        <div class="helper-content">
            <h3>Objective Types:</h3>
            <ul>
                <li><strong>Zombie</strong> - Kill zombies</li>
                <li><strong>Animal</strong> - Kill animals</li>
                <li><strong>Craft</strong> - Craft items</li>
                <li><strong>ItemAmount</strong> - Collect items</li>
                <li><strong>Playtime</strong> - Play time</li>
                <li><strong>Fishing</strong> - Catch fish</li>
            </ul>
            
            <h3>Example:</h3>
            <pre><code>[
  {
    "Id": "quest-id-obj-0",
    "Type": "Zombie",
    "TargetValue": 20,
    "Parameter1": "",
    "Parameter2": "false",
    "Parameter3": "washington",
    "AllowPartialCompletion": true
  }
]</code></pre>
            
            <p><strong>Parameter2:</strong> "true" for radiated zombies, "false" for normal</p>
            <p><strong>Parameter3:</strong> Location name (e.g., "washington")</p>
        </div>
    `;
    document.getElementById('helperModal').style.display = 'block';
}

function showRewardHelper() {
    document.getElementById('helperTitle').textContent = 'Reward Helper';
    document.getElementById('helperContent').innerHTML = `
        <div class="helper-content">
            <h3>Reward Types:</h3>
            <ul>
                <li><strong>1</strong> - Experience (XP)</li>
                <li><strong>2</strong> - Item</li>
                <li><strong>3</strong> - Uconomy (Money)</li>
                <li><strong>4</strong> - Command</li>
                <li><strong>5</strong> - Group</li>
                <li><strong>6</strong> - Vehicle</li>
                <li><strong>7</strong> - Points</li>
                <li><strong>8</strong> - Custom</li>
            </ul>
            
            <h3>Example:</h3>
            <pre><code>[
  {
    "Type": 1,
    "Amount": 500,
    "ItemId": 0,
    "VehicleId": 0
  },
  {
    "Type": 3,
    "Amount": 200,
    "ItemId": 0,
    "VehicleId": 0
  },
  {
    "Type": 2,
    "Amount": 1,
    "ItemId": 1234,
    "VehicleId": 0
  }
]</code></pre>
        </div>
    `;
    document.getElementById('helperModal').style.display = 'block';
}

function closeHelperModal() {
    document.getElementById('helperModal').style.display = 'none';
}

// Add Objective form
function addObjective(data = null) {
    const index = objectiveCounter++;
    const questId = document.getElementById('questId').value || 'quest-id';
    const defaultData = {
        Id: `${questId}-obj-${index}`,
        Type: 'Zombie',
        TargetValue: 1,
        Parameter1: '',
        Parameter2: 'false',
        Parameter3: '',
        AllowPartialCompletion: true
    };
    
    const objData = data || defaultData;
    addObjectiveForm(objData, index);
    updateJsonPreview('objectives');
}

function addObjectiveForm(data, index) {
    const container = document.getElementById('objectivesFormContainer');
    const div = document.createElement('div');
    div.className = 'form-builder-item';
    div.dataset.index = index;
    
    div.innerHTML = `
        <div class="form-builder-item-header">
            <span class="form-builder-item-title">Objective #${index + 1}</span>
            <button type="button" class="form-builder-item-remove" onclick="removeObjective(${index})">🗑️ Remove</button>
        </div>
        <div class="form-builder-grid">
            <div class="form-group">
                <label>ID</label>
                <input type="text" class="objective-field" data-field="Id" data-index="${index}" 
                       value="${escapeHtml(data.Id || '')}" onchange="updateJsonPreview('objectives')">
            </div>
            <div class="form-group">
                <label>Type *</label>
                <select class="objective-field" data-field="Type" data-index="${index}" 
                        onchange="updateJsonPreview('objectives')" required>
                    <option value="Zombie" ${data.Type === 'Zombie' ? 'selected' : ''}>Zombie</option>
                    <option value="Animal" ${data.Type === 'Animal' ? 'selected' : ''}>Animal</option>
                    <option value="Craft" ${data.Type === 'Craft' ? 'selected' : ''}>Craft</option>
                    <option value="ItemAmount" ${data.Type === 'ItemAmount' ? 'selected' : ''}>ItemAmount</option>
                    <option value="Playtime" ${data.Type === 'Playtime' ? 'selected' : ''}>Playtime</option>
                    <option value="Fishing" ${data.Type === 'Fishing' ? 'selected' : ''}>Fishing</option>
                    <option value="Build" ${data.Type === 'Build' ? 'selected' : ''}>Build</option>
                    <option value="Manual" ${data.Type === 'Manual' ? 'selected' : ''}>Manual</option>
                </select>
            </div>
            <div class="form-group">
                <label>Target Value *</label>
                <input type="number" class="objective-field" data-field="TargetValue" data-index="${index}" 
                       value="${data.TargetValue || 1}" min="1" onchange="updateJsonPreview('objectives')" required>
            </div>
            <div class="form-group">
                <label>Parameter 1</label>
                <input type="text" class="objective-field" data-field="Parameter1" data-index="${index}" 
                       value="${escapeHtml(data.Parameter1 || '')}" onchange="updateJsonPreview('objectives')" 
                       placeholder="e.g., Item ID">
            </div>
            <div class="form-group">
                <label>Parameter 2 (Radiated)</label>
                <select class="objective-field" data-field="Parameter2" data-index="${index}" 
                        onchange="updateJsonPreview('objectives')">
                    <option value="false" ${data.Parameter2 === 'false' || !data.Parameter2 ? 'selected' : ''}>Normal</option>
                    <option value="true" ${data.Parameter2 === 'true' ? 'selected' : ''}>Radiated</option>
                </select>
            </div>
            <div class="form-group">
                <label>Parameter 3 (Location)</label>
                <input type="text" class="objective-field" data-field="Parameter3" data-index="${index}" 
                       value="${escapeHtml(data.Parameter3 || '')}" onchange="updateJsonPreview('objectives')" 
                       placeholder="e.g., washington">
            </div>
            <div class="form-group">
                <label>
                    <input type="checkbox" class="objective-field" data-field="AllowPartialCompletion" data-index="${index}" 
                           ${data.AllowPartialCompletion !== false ? 'checked' : ''} 
                           onchange="updateJsonPreview('objectives')">
                    Allow Partial Completion
                </label>
            </div>
        </div>
    `;
    
    container.appendChild(div);
}

function removeObjective(index) {
    const item = document.querySelector(`.form-builder-item[data-index="${index}"]`);
    if (item) {
        item.remove();
        updateJsonPreview('objectives');
    }
}

// Add Reward form
function addReward(data = null) {
    const index = rewardCounter++;
    const defaultData = {
        Type: 1,
        Amount: 100,
        ItemId: 0,
        VehicleId: 0,
        Command: '',
        CustomPayload: ''
    };
    
    const rewardData = data || defaultData;
    addRewardForm(rewardData, index);
    updateJsonPreview('rewards');
}

function addRewardForm(data, index) {
    const container = document.getElementById('rewardsFormContainer');
    const div = document.createElement('div');
    div.className = 'form-builder-item';
    div.dataset.index = index;
    
    div.innerHTML = `
        <div class="form-builder-item-header">
            <span class="form-builder-item-title">Reward #${index + 1}</span>
            <button type="button" class="form-builder-item-remove" onclick="removeReward(${index})">🗑️ Remove</button>
        </div>
        <div class="form-builder-grid">
            <div class="form-group">
                <label>Type *</label>
                <select class="reward-field" data-field="Type" data-index="${index}" 
                        onchange="updateRewardFields(${index}); updateJsonPreview('rewards')" required>
                    <option value="1" ${data.Type == 1 ? 'selected' : ''}>Experience (XP)</option>
                    <option value="2" ${data.Type == 2 ? 'selected' : ''}>Item</option>
                    <option value="3" ${data.Type == 3 ? 'selected' : ''}>Uconomy (Money)</option>
                    <option value="4" ${data.Type == 4 ? 'selected' : ''}>Command</option>
                    <option value="5" ${data.Type == 5 ? 'selected' : ''}>Group</option>
                    <option value="6" ${data.Type == 6 ? 'selected' : ''}>Vehicle</option>
                    <option value="7" ${data.Type == 7 ? 'selected' : ''}>Points</option>
                    <option value="8" ${data.Type == 8 ? 'selected' : ''}>Custom</option>
                </select>
            </div>
            <div class="form-group">
                <label>Amount *</label>
                <input type="number" class="reward-field" data-field="Amount" data-index="${index}" 
                       value="${data.Amount || 0}" min="0" onchange="updateJsonPreview('rewards')" required>
            </div>
            <div class="form-group" id="reward-itemid-${index}" style="display: ${data.Type == 2 ? 'block' : 'none'};">
                <label>Item ID</label>
                <input type="number" class="reward-field" data-field="ItemId" data-index="${index}" 
                       value="${data.ItemId || 0}" min="0" onchange="updateJsonPreview('rewards')">
            </div>
            <div class="form-group" id="reward-vehicleid-${index}" style="display: ${data.Type == 6 ? 'block' : 'none'};">
                <label>Vehicle ID</label>
                <input type="number" class="reward-field" data-field="VehicleId" data-index="${index}" 
                       value="${data.VehicleId || 0}" min="0" onchange="updateJsonPreview('rewards')">
            </div>
            <div class="form-group" id="reward-command-${index}" style="display: ${data.Type == 4 ? 'block' : 'none'};">
                <label>Command</label>
                <input type="text" class="reward-field" data-field="Command" data-index="${index}" 
                       value="${escapeHtml(data.Command || '')}" onchange="updateJsonPreview('rewards')" 
                       placeholder="e.g., give {PlayerID} item 123">
            </div>
            <div class="form-group" id="reward-custom-${index}" style="display: ${data.Type == 8 ? 'block' : 'none'};">
                <label>Custom Payload</label>
                <input type="text" class="reward-field" data-field="CustomPayload" data-index="${index}" 
                       value="${escapeHtml(data.CustomPayload || '')}" onchange="updateJsonPreview('rewards')">
            </div>
        </div>
    `;
    
    container.appendChild(div);
}

function removeReward(index) {
    const item = document.querySelector(`.form-builder-item[data-index="${index}"]`);
    if (item) {
        item.remove();
        updateJsonPreview('rewards');
    }
}

function updateRewardFields(index) {
    const typeSelect = document.querySelector(`.reward-field[data-field="Type"][data-index="${index}"]`);
    const type = parseInt(typeSelect.value);
    
    // Show/hide fields based on type
    document.getElementById(`reward-itemid-${index}`).style.display = type == 2 ? 'block' : 'none';
    document.getElementById(`reward-vehicleid-${index}`).style.display = type == 6 ? 'block' : 'none';
    document.getElementById(`reward-command-${index}`).style.display = type == 4 ? 'block' : 'none';
    document.getElementById(`reward-custom-${index}`).style.display = type == 8 ? 'block' : 'none';
}

// Update JSON preview
function updateJsonPreview(type) {
    let items = [];
    const container = type === 'objectives' 
        ? document.getElementById('objectivesFormContainer')
        : document.getElementById('rewardsFormContainer');
    
    const itemsList = container.querySelectorAll('.form-builder-item');
    
    itemsList.forEach((item, index) => {
        const itemData = {};
        const fields = item.querySelectorAll(`.${type === 'objectives' ? 'objective' : 'reward'}-field`);
        
        fields.forEach(field => {
            const fieldName = field.dataset.field;
            if (field.type === 'checkbox') {
                itemData[fieldName] = field.checked;
            } else if (field.type === 'number') {
                itemData[fieldName] = parseInt(field.value) || 0;
            } else {
                itemData[fieldName] = field.value || '';
            }
        });
        
        items.push(itemData);
    });
    
    const jsonTextarea = document.getElementById(type);
    if (jsonTextarea) {
        jsonTextarea.value = JSON.stringify(items, null, 2);
    }
}

function toggleJsonPreview(type) {
    const preview = document.getElementById(`${type}JsonPreview`);
    if (preview) {
        preview.style.display = preview.style.display === 'none' ? 'block' : 'none';
        if (preview.style.display === 'block') {
            updateJsonPreview(type);
        }
    }
}

// Utility functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showError(message) {
    alert('❌ Error: ' + message);
}

function showSuccess(message) {
    alert('✅ ' + message);
}

// Close modal when clicking outside
window.onclick = function(event) {
    const questModal = document.getElementById('questModal');
    const helperModal = document.getElementById('helperModal');
    
    if (event.target === questModal) {
        closeQuestModal();
    }
    if (event.target === helperModal) {
        closeHelperModal();
    }
}

