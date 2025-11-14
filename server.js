const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Database connection pool
const pool = mysql.createPool({
    host: process.env.DB_HOST || '49.128.184.34',
    port: process.env.DB_PORT || 3406,
    user: process.env.DB_USER || 'u143_8Iv5ZNvRLS',
    password: process.env.DB_PASSWORD || 'uh14Qyd.I.pP@Frog^yLy7kR',
    database: process.env.DB_NAME || 's143_db_unturned',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Test database connection
pool.getConnection()
    .then(connection => {
        console.log('✅ Database connected successfully');
        connection.release();
    })
    .catch(err => {
        console.error('❌ Database connection failed:', err.message);
    });

// ============================================
// API ROUTES
// ============================================

// Get all quests
app.get('/api/quests', async (req, res) => {
    try {
        const [rows] = await pool.execute(
            'SELECT * FROM quests ORDER BY OrderIndex, Id'
        );
        res.json({ success: true, data: rows });
    } catch (error) {
        console.error('Error fetching quests:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get quest by ID
app.get('/api/quests/:id', async (req, res) => {
    try {
        const [rows] = await pool.execute(
            'SELECT * FROM quests WHERE Id = ?',
            [req.params.id]
        );
        if (rows.length === 0) {
            return res.status(404).json({ success: false, error: 'Quest not found' });
        }
        res.json({ success: true, data: rows[0] });
    } catch (error) {
        console.error('Error fetching quest:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Create new quest
app.post('/api/quests', async (req, res) => {
    try {
        const {
            Id,
            DisplayName,
            Type,
            Description,
            Reward,
            CooldownMinutes,
            MaxCompletionsPerWindow,
            Enabled,
            Objectives,
            Rewards,
            OrderIndex,
            Tags
        } = req.body;

        // Validate required fields
        if (!Id || !DisplayName || Type === undefined) {
            return res.status(400).json({
                success: false,
                error: 'Id, DisplayName, and Type are required'
            });
        }

        // Convert arrays to JSON strings
        const objectivesJson = JSON.stringify(Objectives || []);
        const rewardsJson = JSON.stringify(Rewards || []);
        const tagsJson = JSON.stringify(Tags || []);

            const [result] = await pool.execute(
            `INSERT INTO quests (
                Id, DisplayName, Type, Description, Reward, 
                CooldownMinutes, MaxCompletionsPerWindow, Enabled, 
                Objectives, Rewards, OrderIndex, Tags, RequiredFactionTier
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                DisplayName = VALUES(DisplayName),
                Type = VALUES(Type),
                Description = VALUES(Description),
                Reward = VALUES(Reward),
                CooldownMinutes = VALUES(CooldownMinutes),
                MaxCompletionsPerWindow = VALUES(MaxCompletionsPerWindow),
                Enabled = VALUES(Enabled),
                Objectives = VALUES(Objectives),
                Rewards = VALUES(Rewards),
                OrderIndex = VALUES(OrderIndex),
                Tags = VALUES(Tags),
                RequiredFactionTier = VALUES(RequiredFactionTier),
                UpdatedAt = CURRENT_TIMESTAMP`,
            [
                Id,
                DisplayName,
                Type,
                Description || '',
                Reward || '',
                CooldownMinutes || 0,
                MaxCompletionsPerWindow || 1,
                Enabled !== undefined ? Enabled : true,
                objectivesJson,
                rewardsJson,
                OrderIndex || 0,
                tagsJson,
                req.body.RequiredFactionTier || 0
            ]
        );

        res.json({
            success: true,
            message: 'Quest created/updated successfully',
            data: { Id, ...req.body }
        });
    } catch (error) {
        console.error('Error creating quest:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Update quest
app.put('/api/quests/:id', async (req, res) => {
    try {
        const questId = req.params.id;
            const {
                DisplayName,
                Type,
                Description,
                Reward,
                CooldownMinutes,
                MaxCompletionsPerWindow,
                Enabled,
                Objectives,
                Rewards,
                OrderIndex,
                Tags,
                RequiredFactionTier
            } = req.body;

        // Convert arrays to JSON strings
        const objectivesJson = JSON.stringify(Objectives || []);
        const rewardsJson = JSON.stringify(Rewards || []);
        const tagsJson = JSON.stringify(Tags || []);

        const [result] = await pool.execute(
            `UPDATE quests SET
                DisplayName = ?,
                Type = ?,
                Description = ?,
                Reward = ?,
                CooldownMinutes = ?,
                MaxCompletionsPerWindow = ?,
                Enabled = ?,
                Objectives = ?,
                Rewards = ?,
                OrderIndex = ?,
                Tags = ?,
                RequiredFactionTier = ?,
                UpdatedAt = CURRENT_TIMESTAMP
            WHERE Id = ?`,
            [
                DisplayName,
                Type,
                Description || '',
                Reward || '',
                CooldownMinutes || 0,
                MaxCompletionsPerWindow || 1,
                Enabled !== undefined ? Enabled : true,
                objectivesJson,
                rewardsJson,
                OrderIndex || 0,
                tagsJson,
                RequiredFactionTier || 0,
                questId
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, error: 'Quest not found' });
        }

        res.json({
            success: true,
            message: 'Quest updated successfully'
        });
    } catch (error) {
        console.error('Error updating quest:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Delete quest
app.delete('/api/quests/:id', async (req, res) => {
    try {
        const [result] = await pool.execute(
            'DELETE FROM quests WHERE Id = ?',
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, error: 'Quest not found' });
        }

        res.json({
            success: true,
            message: 'Quest deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting quest:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Toggle quest enabled status
app.patch('/api/quests/:id/toggle', async (req, res) => {
    try {
        const [result] = await pool.execute(
            'UPDATE quests SET Enabled = NOT Enabled, UpdatedAt = CURRENT_TIMESTAMP WHERE Id = ?',
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, error: 'Quest not found' });
        }

        res.json({
            success: true,
            message: 'Quest status toggled successfully'
        });
    } catch (error) {
        console.error('Error toggling quest:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get quest statistics
app.get('/api/stats', async (req, res) => {
    try {
        const [totalQuests] = await pool.execute('SELECT COUNT(*) as total FROM quests');
        const [enabledQuests] = await pool.execute('SELECT COUNT(*) as total FROM quests WHERE Enabled = 1');
        const [byType] = await pool.execute(
            'SELECT Type, COUNT(*) as count FROM quests GROUP BY Type'
        );

        res.json({
            success: true,
            data: {
                total: totalQuests[0].total,
                enabled: enabledQuests[0].total,
                disabled: totalQuests[0].total - enabledQuests[0].total,
                byType: byType
            }
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Serve frontend
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Quest Web Manager running on http://localhost:${PORT}`);
    console.log(`📊 Database: ${process.env.DB_NAME || 's143_db_unturned'}`);
});

