(function() {
    'use strict';

    // =====================================================
    // 核心数据结构定义
    // =====================================================

    const DataSchema = {
        World: {
            id: 'string',
            name: 'string',
            type: 'string',
            createdAt: 'datetime',
            updatedAt: 'datetime',
            settings: {
                tone: 'string',
                timeStart: 'datetime',
                adultContent: 'number',
                mode: 'string'
            },
            worldview: 'string',
            background: 'string',
            rules: ['string'],
            keywords: ['string']
        },

        Character: {
            id: 'string',
            worldId: 'string',
            name: 'string',
            isMain: 'boolean',
            baseProfile: {
                age: 'number',
                gender: 'string',
                appearance: 'string',
                personality: 'string'
            },
            dynamicProfile: {
                currentStatus: 'string',
                mood: 'string',
                location: 'string'
            },
            stats: {
                health: 'number',
                energy: 'number',
                arousal: 'number',
                affection: 'number'
            },
            inventory: ['string'],
            relationships: 'object'
        },

        Story: {
            id: 'string',
            worldId: 'string',
            startTime: 'datetime',
            endTime: 'datetime',
            summary: 'string',
            mainCharacters: ['string'],
            keyEvents: ['string'],
            choices: ['object']
        },

        Scene: {
            id: 'string',
            storyId: 'string',
            time: 'datetime',
            content: 'string',
            choices: ['object'],
            characters: ['string'],
            location: 'string',
            mood: 'string'
        },

        Task: {
            id: 'string',
            worldId: 'string',
            title: 'string',
            description: 'string',
            type: 'string',
            status: 'string',
            target: 'string',
            reward: 'object'
        },

        Item: {
            id: 'string',
            name: 'string',
            type: 'string',
            durability: 'number',
            maxDurability: 'number',
            effects: 'object',
            owner: 'string'
        }
    };

    // =====================================================
    // 工具函数
    // =====================================================

    function generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    function deepClone(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    // =====================================================
    // 数据管理器 - DataManager
    // =====================================================

    const DataManager = {
        _cache: {},

        init(worldId) {
            this._cache[worldId] = this._cache[worldId] || {
                world: null,
                characters: [],
                stories: [],
                currentStory: null,
                tasks: [],
                inventory: [],
                time: null,
                hentaiSettings: null
            };
            return this._cache[worldId];
        },

        // 世界相关
        getWorlds() {
            const data = localStorage.getItem('worlds');
            return data ? JSON.parse(data) : [];
        },

        getWorld(worldId) {
            const worlds = this.getWorlds();
            return worlds.find(w => w.id === worldId);
        },

        saveWorld(world) {
            const worlds = this.getWorlds();
            const index = worlds.findIndex(w => w.id === world.id);
            if (index >= 0) {
                worlds[index] = world;
            } else {
                worlds.push(world);
            }
            localStorage.setItem('worlds', JSON.stringify(worlds));
        },

        deleteWorld(worldId) {
            const worlds = this.getWorlds().filter(w => w.id !== worldId);
            localStorage.setItem('worlds', JSON.stringify(worlds));
            localStorage.removeItem(`world_${worldId}`);
        },

        // 角色相关
        getCharacters(worldId) {
            const data = this._getWorldData(worldId);
            return data.characters || [];
        },

        getMainCharacters(worldId) {
            return this.getCharacters(worldId).filter(c => c.isMain);
        },

        getTempCharacters(worldId) {
            return this.getCharacters(worldId).filter(c => !c.isMain);
        },

        getCharacter(worldId, characterId) {
            return this.getCharacters(worldId).find(c => c.id === characterId);
        },

        addCharacter(worldId, character) {
            const data = this._getWorldData(worldId);
            character.id = character.id || generateId();
            character.worldId = worldId;
            data.characters.push(character);
            this._saveWorldData(worldId, data);
            return character;
        },

        updateCharacter(worldId, characterId, updates) {
            const data = this._getWorldData(worldId);
            const index = data.characters.findIndex(c => c.id === characterId);
            if (index >= 0) {
                data.characters[index] = { ...data.characters[index], ...updates };
                this._saveWorldData(worldId, data);
            }
        },

        deleteCharacter(worldId, characterId) {
            const data = this._getWorldData(worldId);
            data.characters = data.characters.filter(c => c.id !== characterId);
            this._saveWorldData(worldId, data);
        },

        // 角色数值
        getCharacterStats(worldId, characterId) {
            const char = this.getCharacter(worldId, characterId);
            return char ? char.stats : null;
        },

        updateCharacterStat(worldId, characterId, statName, value) {
            const data = this._getWorldData(worldId);
            const char = data.characters.find(c => c.id === characterId);
            if (char && char.stats && statName in char.stats) {
                char.stats[statName] = Math.max(0, Math.min(100, value));
                this._saveWorldData(worldId, data);
            }
        },

        updateCharacterStats(worldId, characterId, stats) {
            const data = this._getWorldData(worldId);
            const char = data.characters.find(c => c.id === characterId);
            if (char) {
                char.stats = char.stats || {};
                Object.keys(stats).forEach(key => {
                    char.stats[key] = Math.max(0, Math.min(100, stats[key]));
                });
                this._saveWorldData(worldId, data);
            }
        },

        // 角色档案
        getCharacterProfile(worldId, characterId) {
            const char = this.getCharacter(worldId, characterId);
            return char ? { base: char.baseProfile, dynamic: char.dynamicProfile } : null;
        },

        updateCharacterProfile(worldId, characterId, section, key, value) {
            const data = this._getWorldData(worldId);
            const char = data.characters.find(c => c.id === characterId);
            if (char) {
                if (section === 'base' && char.baseProfile) {
                    char.baseProfile[key] = value;
                } else if (section === 'dynamic' && char.dynamicProfile) {
                    char.dynamicProfile[key] = value;
                }
                this._saveWorldData(worldId, data);
            }
        },

        saveCharacterProfile(worldId, characterId, profile) {
            const data = this._getWorldData(worldId);
            const char = data.characters.find(c => c.id === characterId);
            if (char) {
                if (profile.base) {
                    char.baseProfile = { ...char.baseProfile, ...profile.base };
                }
                if (profile.dynamic) {
                    char.dynamicProfile = { ...char.dynamicProfile, ...profile.dynamic };
                }
                this._saveWorldData(worldId, data);
            }
        },

        // 角色关系
        getRelationships(worldId) {
            const chars = this.getCharacters(worldId);
            const relationships = {};
            chars.forEach(c => {
                relationships[c.id] = c.relationships || {};
            });
            return relationships;
        },

        updateRelationship(worldId, charId, targetId, type, value) {
            const data = this._getWorldData(worldId);
            const char = data.characters.find(c => c.id === charId);
            if (char) {
                char.relationships = char.relationships || {};
                char.relationships[targetId] = char.relationships[targetId] || {};
                char.relationships[targetId][type] = value;
                this._saveWorldData(worldId, data);
            }
        },

        // 故事相关
        getStories(worldId, limit = 50) {
            const key = `stories_${worldId}`;
            const data = localStorage.getItem(key);
            const stories = data ? JSON.parse(data) : [];
            return stories.slice(0, limit);
        },

        getCurrentStory(worldId) {
            const key = `currentStory_${worldId}`;
            const data = localStorage.getItem(key);
            if (!data || data === 'null') return null;
            try {
                const story = JSON.parse(data);
                return story;
            } catch (e) {
                console.error('解析当前故事失败:', e);
                return null;
            }
        },

        saveCurrentStory(worldId, story) {
            const key = `currentStory_${worldId}`;
            if (story === null || story === undefined) {
                localStorage.removeItem(key);
            } else {
                localStorage.setItem(key, JSON.stringify(story));
            }
        },

        saveStoryToHistory(worldId, story) {
            const key = `stories_${worldId}`;
            const data = localStorage.getItem(key);
            const stories = data ? JSON.parse(data) : [];
            
            // 只保存摘要和关键信息，减少存储占用
            const storySummary = {
                id: story.id,
                worldId: story.worldId,
                startTime: story.startTime,
                endTime: story.endTime,
                summary: story.summary,
                mainCharacters: story.mainCharacters,
                keyEvents: story.keyEvents,
                mode: story.mode
            };
            
            stories.unshift(storySummary);
            if (stories.length > 50) stories.length = 50;
            localStorage.setItem(key, JSON.stringify(stories));
        },

        getStorySummary(worldId) {
            const stories = this.getStories(worldId, 5);
            return stories.map(s => ({
                id: s.id,
                startTime: s.startTime,
                endTime: s.endTime,
                summary: s.summary,
                mainCharacters: s.mainCharacters
            }));
        },

        // 物品相关
        getInventory(worldId, characterId = null) {
            const data = this._getWorldData(worldId);
            if (characterId) {
                const char = data.characters.find(c => c.id === characterId);
                return char ? char.inventory : [];
            }
            return data.inventory || [];
        },

        addItem(worldId, item, ownerId = null) {
            const data = this._getWorldData(worldId);
            item.id = item.id || generateId();

            if (ownerId) {
                const char = data.characters.find(c => c.id === ownerId);
                if (char) {
                    char.inventory = char.inventory || [];
                    char.inventory.push(item.id);
                }
            } else {
                data.inventory = data.inventory || [];
                data.inventory.push(item);
            }
            this._saveWorldData(worldId, data);
            return item;
        },

        removeItem(worldId, itemId, ownerId = null) {
            const data = this._getWorldData(worldId);
            if (ownerId) {
                const char = data.characters.find(c => c.id === ownerId);
                if (char && char.inventory) {
                    char.inventory = char.inventory.filter(id => id !== itemId);
                }
            } else if (data.inventory) {
                data.inventory = data.inventory.filter(i => i.id !== itemId);
            }
            this._saveWorldData(worldId, data);
        },

        useItem(worldId, itemId, ownerId) {
            const data = this._getWorldData(worldId);
            let item = null;

            const char = data.characters.find(c => c.id === ownerId);
            if (char && char.inventory) {
                item = char.inventory.find(i => (i.id || i) === itemId);
            }

            if (!item && data.inventory) {
                item = data.inventory.find(i => i.id === itemId);
            }

            if (item && item.durability !== undefined) {
                item.durability--;
                if (item.durability <= 0) {
                    this.removeItem(worldId, itemId, ownerId);
                } else {
                    this._saveWorldData(worldId, data);
                }
            }
        },

        // 任务相关
        getTasks(worldId) {
            const data = this._getWorldData(worldId);
            return data.tasks || [];
        },

        addTask(worldId, task) {
            const data = this._getWorldData(worldId);
            task.id = task.id || generateId();
            task.worldId = worldId;
            task.status = task.status || 'active';
            data.tasks = data.tasks || [];
            data.tasks.push(task);
            this._saveWorldData(worldId, data);
            return task;
        },

        updateTask(worldId, taskId, updates) {
            const data = this._getWorldData(worldId);
            const task = data.tasks.find(t => t.id === taskId);
            if (task) {
                Object.assign(task, updates);
                this._saveWorldData(worldId, data);
            }
        },

        completeTask(worldId, taskId) {
            this.updateTask(worldId, taskId, { status: 'completed' });
        },

        // 色色系统设置
        getHentaiSettings(worldId) {
            const world = this.getWorld(worldId);
            return world ? world.hentaiSettings : this._getDefaultHentaiSettings();
        },

        _getDefaultHentaiSettings() {
            return {
                enabled: true,
                intensity: 50,
                variety: 50,
                scenes: {
                    dialogue: true,
                   道具: true,
                    action: true,
                    body: true,
                    pose: true,
                    location: true,
                    style: true,
                    extreme: false,
                    weird: false
                }
            };
        },

        saveHentaiSettings(worldId, settings) {
            const world = this.getWorld(worldId);
            if (world) {
                world.hentaiSettings = settings;
                this.saveWorld(world);
            }
        },

        // 私有方法
        _getWorldData(worldId) {
            if (!this._cache[worldId]) {
                this.init(worldId);
                const saved = localStorage.getItem(`world_${worldId}`);
                if (saved) {
                    const parsed = JSON.parse(saved);
                    this._cache[worldId] = { ...this._cache[worldId], ...parsed };
                }
            }
            return this._cache[worldId];
        },

        _saveWorldData(worldId, data) {
            localStorage.setItem(`world_${worldId}`, JSON.stringify(data));
        }
    };

    // =====================================================
    // 时间管理器 - TimeManager
    // =====================================================

    const TimeManager = {
        getTime(worldId) {
            const data = DataManager._getWorldData(worldId);
            return data.time || this._getDefaultTime();
        },

        setTime(worldId, time) {
            const data = DataManager._getWorldData(worldId);
            data.time = time;
            DataManager._saveWorldData(worldId, data);
        },

        advanceTime(worldId, amount, unit = 'hours') {
            const current = this.getTime(worldId);
            const newTime = new Date(current.timestamp);

            switch (unit) {
                case 'minutes': newTime.setMinutes(newTime.getMinutes() + amount); break;
                case 'hours': newTime.setHours(newTime.getHours() + amount); break;
                case 'days': newTime.setDate(newTime.getDate() + amount); break;
                case 'weeks': newTime.setDate(newTime.getDate() + amount * 7); break;
                case 'months': newTime.setMonth(newTime.getMonth() + amount); break;
                case 'years': newTime.setFullYear(newTime.getFullYear() + amount); break;
            }

            this.setTime(worldId, {
                timestamp: newTime.getTime(),
                formatted: this._formatTime(newTime)
            });

            return newTime;
        },

        _getDefaultTime() {
            const now = new Date();
            return {
                timestamp: now.getTime(),
                formatted: this._formatTime(now)
            };
        },

        _formatTime(date) {
            const year = date.getFullYear();
            const month = date.getMonth() + 1;
            const day = date.getDate();
            const hour = date.getHours();
            const minute = date.getMinutes();
            const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
            const weekday = weekdays[date.getDay()];
            return `${year}年${month}月${day}日 ${weekday} ${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        },

        getTimeDifference(worldId, targetTime) {
            const current = this.getTime(worldId);
            const diff = new Date(targetTime) - new Date(current.timestamp);
            const hours = Math.floor(diff / (1000 * 60 * 60));
            const days = Math.floor(hours / 24);
            return { hours, days, total: diff };
        },

        isCharacterActive(worldId, characterId) {
            const character = DataManager.getCharacter(worldId, characterId);
            if (!character || !character.baseProfile) return false;

            const birthDate = character.baseProfile.birthDate;
            if (!birthDate) return true;

            const current = new Date(this.getTime(worldId).timestamp);
            const birth = new Date(birthDate);
            return current >= birth;
        },

        getCharacterAge(worldId, characterId) {
            const character = DataManager.getCharacter(worldId, characterId);
            if (!character) return null;
            
            if (character.baseProfile?.age) {
                return character.baseProfile.age;
            }
            
            if (!character.baseProfile || !character.baseProfile.birthDate) return null;

            const current = new Date(this.getTime(worldId).timestamp);
            const birth = new Date(character.baseProfile.birthDate);
            let age = current.getFullYear() - birth.getFullYear();
            const monthDiff = current.getMonth() - birth.getMonth();
            if (monthDiff < 0 || (monthDiff === 0 && current.getDate() < birth.getDate())) {
                age--;
            }
            return age;
        }
    };

    // =====================================================
    // 世界管理器 - WorldManager
    // =====================================================

    const WorldManager = {
        create(config) {
            const world = {
                id: generateId(),
                name: config.name,
                type: config.type || '自定义',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                settings: {
                    tone: config.tone || '中性',
                    timeStart: config.timeStart || new Date().toISOString(),
                    adultContent: config.adultContent || 50,
                    mode: config.mode || '互动'
                },
                worldview: config.worldview || '',
                background: config.background || '',
                rules: config.rules || [],
                keywords: config.keywords || [],
                hentaiSettings: DataManager._getDefaultHentaiSettings()
            };

            DataManager.saveWorld(world);
            DataManager.init(world.id);

            const data = DataManager._getWorldData(world.id);
            data.world = world;
            data.time = { timestamp: new Date(world.settings.timeStart).getTime(), formatted: TimeManager._formatTime(new Date(world.settings.timeStart)) };
            DataManager._saveWorldData(world.id, data);

            if (config.mainCharacters && config.mainCharacters.length > 0) {
                config.mainCharacters.forEach(char => {
                    char.isMain = true;
                    DataManager.addCharacter(world.id, char);
                });
            }

            return world;
        },

        getAll() {
            return DataManager.getWorlds();
        },

        get(worldId) {
            return DataManager.getWorld(worldId);
        },

        update(worldId, updates) {
            const world = DataManager.getWorld(worldId);
            if (world) {
                Object.assign(world, updates);
                world.updatedAt = new Date().toISOString();
                DataManager.saveWorld(world);
            }
        },

        delete(worldId) {
            DataManager.deleteWorld(worldId);
        }
    };

    // =====================================================
    // 物品管理器 - InventoryManager
    // =====================================================

    const InventoryManager = {
        getItems(worldId, characterId = null) {
            const data = DataManager._getWorldData(worldId);
            if (!data) return [];
            
            const allItems = characterId 
                ? (data.characters?.find(c => c.id === characterId)?.inventory || [])
                : (data.inventory || []);
            
            if (!allItems || !Array.isArray(allItems)) return [];
            
            return allItems.map(itemId => {
                if (typeof itemId === 'object') return itemId;
                const worldItems = data.inventory || [];
                return worldItems.find(i => i.id === itemId);
            }).filter(Boolean);
        },

        createItem(config) {
            const item = {
                id: generateId(),
                name: config.name,
                type: config.type || 'misc',
                durability: config.durability || config.maxDurability || 1,
                maxDurability: config.maxDurability || 1,
                effects: config.effects || {},
                description: config.description || '',
                icon: config.icon || '📦'
            };
            return item;
        },

        giveItem(worldId, item, ownerId = null) {
            return DataManager.addItem(worldId, item, ownerId);
        },

        takeItem(worldId, itemId, ownerId = null) {
            DataManager.removeItem(worldId, itemId, ownerId);
        },

        useItem(worldId, itemId, ownerId, targetId = null) {
            const data = DataManager._getWorldData(worldId);
            let item = null;

            if (ownerId) {
                const char = data.characters.find(c => c.id === ownerId);
                if (char && char.inventory) {
                    const itemRef = char.inventory.find(i => (i.id || i) === itemId);
                    if (typeof itemRef === 'object') item = itemRef;
                }
            }

            if (!item) {
                item = (data.inventory || []).find(i => i.id === itemId);
            }

            if (!item) return null;

            if (item.effects) {
                if (item.effects.arousal && targetId) {
                    DataManager.updateCharacterStat(worldId, targetId, 'arousal', (DataManager.getCharacterStats(worldId, targetId)?.arousal || 0) + item.effects.arousal);
                }
                if (item.effects.energy && targetId) {
                    DataManager.updateCharacterStat(worldId, targetId, 'energy', (DataManager.getCharacterStats(worldId, targetId)?.energy || 0) + item.effects.energy);
                }
            }

            DataManager.useItem(worldId, itemId, ownerId);
            return item;
        }
    };

    // =====================================================
    // 任务管理器 - TaskManager
    // =====================================================

    const TaskManager = {
        getTasks(worldId, status = null) {
            let tasks = DataManager.getTasks(worldId);
            if (status) {
                tasks = tasks.filter(t => t.status === status);
            }
            return tasks;
        },

        createTask(worldId, config) {
            const task = {
                title: config.title,
                description: config.description,
                type: config.type || 'system',
                status: 'active',
                target: config.target,
                progress: config.progress || 0,
                maxProgress: config.maxProgress || 1,
                reward: config.reward || {},
                createdAt: new Date().toISOString()
            };
            return DataManager.addTask(worldId, task);
        },

        updateProgress(worldId, taskId, progress) {
            const tasks = DataManager.getTasks(worldId);
            const task = tasks.find(t => t.id === taskId);
            if (task) {
                task.progress = progress;
                if (task.progress >= task.maxProgress) {
                    this.completeTask(worldId, taskId);
                } else {
                    DataManager.updateTask(worldId, taskId, { progress });
                }
            }
        },

        completeTask(worldId, taskId) {
            const tasks = DataManager.getTasks(worldId);
            const task = tasks.find(t => t.id === taskId);
            if (task && task.reward) {
                if (task.reward.item) {
                    InventoryManager.giveItem(worldId, task.reward.item, task.reward.owner);
                }
                if (task.reward.stats) {
                    Object.entries(task.reward.stats).forEach(([charId, stats]) => {
                        Object.entries(stats).forEach(([stat, value]) => {
                            DataManager.updateCharacterStat(worldId, charId, stat, (DataManager.getCharacterStats(worldId, charId)?.[stat] || 0) + value);
                        });
                    });
                }
            }
            DataManager.completeTask(worldId, taskId);
        },

        suggestTasks(worldId) {
            const stories = DataManager.getStories(worldId, 1);
            const current = DataManager.getCurrentStory(worldId);
            const suggestions = [];

            if (!stories.length && !current) {
                suggestions.push({
                    title: '开始第一个故事',
                    description: '创建你的第一个故事剧情',
                    type: 'suggestion'
                });
            }

            const mainChars = DataManager.getMainCharacters(worldId);
            mainChars.forEach(char => {
                const stats = DataManager.getCharacterStats(worldId, char.id);
                if (stats && stats.arousal > 70) {
                    suggestions.push({
                        title: `帮助 ${char.name} 降火`,
                        description: `${char.name} 似乎很躁动...`,
                        type: 'suggestion',
                        priority: 'high'
                    });
                }
            });

            return suggestions;
        },

        generateSmartSuggestions(worldId) {
            const suggestions = [];
            const stories = DataManager.getStories(worldId);
            const current = DataManager.getCurrentStory(worldId);
            const mainChars = DataManager.getMainCharacters(worldId);
            const world = DataManager.getWorld(worldId);

            if (stories.length > 0 && !current) {
                suggestions.push({
                    title: '继续故事',
                    description: '基于上次剧情继续发展',
                    type: 'continue',
                    icon: '🔄'
                });
            }

            if (mainChars.length >= 2) {
                const relationships = mainChars.flatMap(c => 
                    Object.values(c.relationships || {}).map(r => ({...r, char: c.name}))
                );
                const closeRels = relationships.filter(r => r.affection > 70);
                if (closeRels.length > 0) {
                    suggestions.push({
                        title: '加深关系',
                        description: `${closeRels[0].char}和某人感情很好...`,
                        type: 'relationship',
                        icon: '💕'
                    });
                }
            }

            if (world?.settings?.tone === '浪漫') {
                suggestions.push({
                    title: '浪漫邂逅',
                    description: '创造一个浪漫的场景',
                    type: 'romance',
                    icon: '🌹'
                });
            } else if (world?.settings?.tone === '冒险') {
                suggestions.push({
                    title: '冒险挑战',
                    description: '安排一场冒险旅程',
                    type: 'adventure',
                    icon: '⚔️'
                });
            }

            mainChars.forEach(char => {
                const stats = DataManager.getCharacterStats(worldId, char.id);
                if (stats && stats.health < 30) {
                    suggestions.push({
                        title: `照顾 ${char.name}`,
                        description: `${char.name} 需要休息`,
                        type: 'care',
                        icon: '💊'
                    });
                }
            });

            return suggestions;
        }
    };

    // =====================================================
    // 目标管理器 - GoalManager
    // =====================================================

    const GoalManager = {
        getGoals(worldId) {
            const data = DataManager._getWorldData(worldId);
            return data.goals || [];
        },

        addGoal(worldId, goal) {
            const data = DataManager._getWorldData(worldId);
            data.goals = data.goals || [];
            goal.id = generateId();
            goal.createdAt = new Date().toISOString();
            goal.status = 'active';
            goal.progress = goal.progress || 0;
            data.goals.push(goal);
            DataManager._saveWorldData(worldId, data);
            return goal;
        },

        updateGoalProgress(worldId, goalId, progress) {
            const data = DataManager._getWorldData(worldId);
            const goal = data.goals?.find(g => g.id === goalId);
            if (goal) {
                goal.progress = progress;
                if (goal.progress >= goal.target) {
                    goal.status = 'completed';
                    goal.completedAt = new Date().toISOString();
                }
                DataManager._saveWorldData(worldId, data);
            }
        },

        completeGoal(worldId, goalId) {
            const data = DataManager._getWorldData(worldId);
            const goal = data.goals?.find(g => g.id === goalId);
            if (goal) {
                goal.status = 'completed';
                goal.progress = goal.target;
                goal.completedAt = new Date().toISOString();
                DataManager._saveWorldData(worldId, data);
            }
        },

        deleteGoal(worldId, goalId) {
            const data = DataManager._getWorldData(worldId);
            data.goals = data.goals?.filter(g => g.id !== goalId) || [];
            DataManager._saveWorldData(worldId, data);
        },

        addMilestone(worldId, goalId, milestone) {
            const data = DataManager._getWorldData(worldId);
            const goal = data.goals?.find(g => g.id === goalId);
            if (goal) {
                goal.milestones = goal.milestones || [];
                milestone.id = generateId();
                milestone.status = milestone.status || 'pending';
                goal.milestones.push(milestone);
                DataManager._saveWorldData(worldId, data);
            }
        },

        completeMilestone(worldId, goalId, milestoneId) {
            const data = DataManager._getWorldData(worldId);
            const goal = data.goals?.find(g => g.id === goalId);
            const milestone = goal?.milestones?.find(m => m.id === milestoneId);
            if (milestone) {
                milestone.status = 'completed';
                milestone.completedAt = new Date().toISOString();
                this.updateGoalProgress(worldId, goalId, (goal.milestones.filter(m => m.status === 'completed').length));
                DataManager._saveWorldData(worldId, data);
            }
        },

        renderGoalPanel(worldId) {
            const goals = this.getGoals(worldId);
            if (goals.length === 0) {
                return `
                    <div class="goal-empty">
                        <p>暂无目标</p>
                        <button class="btn btn-secondary" onclick="GoalManager.showAddGoalModal('${worldId}')">+ 添加目标</button>
                    </div>
                `;
            }

            return `
                <div class="goal-list">
                    ${goals.map(goal => this.renderGoalItem(worldId, goal)).join('')}
                </div>
                <button class="btn btn-secondary" onclick="GoalManager.showAddGoalModal('${worldId}')" style="margin-top: 16px;">+ 添加目标</button>
            `;
        },

        renderGoalItem(worldId, goal) {
            const progress = Math.min(100, Math.round((goal.progress / goal.target) * 100));
            const statusIcon = goal.status === 'completed' ? '✅' : '🎯';
            
            return `
                <div class="goal-item" data-goal-id="${goal.id}">
                    <div class="goal-header">
                        <span class="goal-icon">${statusIcon}</span>
                        <span class="goal-title">${goal.title}</span>
                        <button class="goal-delete" onclick="GoalManager.deleteGoal('${worldId}', '${goal.id}')">×</button>
                    </div>
                    <div class="goal-desc">${goal.description || ''}</div>
                    <div class="goal-progress-bar">
                        <div class="goal-progress-fill" style="width: ${progress}%"></div>
                    </div>
                    <div class="goal-progress-text">${goal.progress} / ${goal.target} (${progress}%)</div>
                    ${goal.milestones?.length ? `
                        <div class="milestone-list">
                            ${goal.milestones.map(m => `
                                <div class="milestone-item ${m.status}" onclick="GoalManager.toggleMilestone('${worldId}', '${goal.id}', '${m.id}')">
                                    <span class="milestone-check">${m.status === 'completed' ? '✓' : '○'}</span>
                                    <span class="milestone-title">${m.title}</span>
                                </div>
                            `).join('')}
                        </div>
                    ` : ''}
                    <button class="btn btn-secondary btn-sm" onclick="GoalManager.showAddMilestoneModal('${worldId}', '${goal.id}')" style="margin-top: 8px;">+ 添加阶段</button>
                </div>
            `;
        },

        toggleMilestone(worldId, goalId, milestoneId) {
            const data = DataManager._getWorldData(worldId);
            const goal = data.goals?.find(g => g.id === goalId);
            const milestone = goal?.milestones?.find(m => m.id === milestoneId);
            if (milestone) {
                if (milestone.status === 'completed') {
                    milestone.status = 'pending';
                    milestone.completedAt = null;
                } else {
                    this.completeMilestone(worldId, goalId, milestoneId);
                }
                DataManager._saveWorldData(worldId, data);
                this.refreshGoalPanel(worldId);
            }
        },

        refreshGoalPanel(worldId) {
            const panel = document.getElementById('goalPanelContent');
            if (panel) {
                panel.innerHTML = this.renderGoalPanel(worldId);
            }
        },

        showAddGoalModal(worldId) {
            document.getElementById('modalTitle').textContent = '添加目标';
            document.getElementById('modalBody').innerHTML = `
                <div class="form-group">
                    <label>目标名称</label>
                    <input type="text" id="goalTitle" placeholder="例如：攻略所有角色">
                </div>
                <div class="form-group">
                    <label>目标描述</label>
                    <textarea id="goalDescription" rows="2" placeholder="描述这个目标"></textarea>
                </div>
                <div class="form-group">
                    <label>目标类型</label>
                    <select id="goalType" style="width:100%;padding:10px;border:1px solid var(--border);border-radius:8px;">
                        <option value="story">剧情目标</option>
                        <option value="relationship">关系目标</option>
                        <option value="exploration">探索目标</option>
                        <option value="custom">自定义</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>目标数值</label>
                    <input type="number" id="goalTarget" value="1" min="1">
                </div>
                <button class="btn" onclick="GoalManager.addGoalFromModal('${worldId}')">确认添加</button>
            `;
            document.getElementById('modalOverlay').classList.add('active');
        },

        addGoalFromModal(worldId) {
            const title = document.getElementById('goalTitle').value.trim();
            const description = document.getElementById('goalDescription').value.trim();
            const type = document.getElementById('goalType').value;
            const target = parseInt(document.getElementById('goalTarget').value) || 1;

            if (!title) {
                showNotification('请输入目标名称', 'error');
                return;
            }

            this.addGoal(worldId, { title, description, type, target, progress: 0 });
            closeModal();
            showNotification('目标添加成功', 'success');
            this.refreshGoalPanel(worldId);
        },

        showAddMilestoneModal(worldId, goalId) {
            document.getElementById('modalTitle').textContent = '添加阶段目标';
            document.getElementById('modalBody').innerHTML = `
                <div class="form-group">
                    <label>阶段名称</label>
                    <input type="text" id="milestoneTitle" placeholder="例如：完成第一章">
                </div>
                <div class="form-group">
                    <label>阶段描述</label>
                    <textarea id="milestoneDescription" rows="2" placeholder="描述这个阶段"></textarea>
                </div>
                <button class="btn" onclick="GoalManager.addMilestoneFromModal('${worldId}', '${goalId}')">确认添加</button>
            `;
            document.getElementById('modalOverlay').classList.add('active');
        },

        addMilestoneFromModal(worldId, goalId) {
            const title = document.getElementById('milestoneTitle').value.trim();
            const description = document.getElementById('milestoneDescription').value.trim();

            if (!title) {
                showNotification('请输入阶段名称', 'error');
                return;
            }

            this.addMilestone(worldId, goalId, { title, description });
            closeModal();
            showNotification('阶段添加成功', 'success');
            this.refreshGoalPanel(worldId);
        }
    };

    // =====================================================
    // 角色面板管理器 - CharacterPanelManager
    // =====================================================

    const CharacterPanelManager = {
        getPanelData(worldId, characterId) {
            DataManager.init(worldId);
            const character = DataManager.getCharacter(worldId, characterId);
            if (!character) return null;

            const stats = DataManager.getCharacterStats(worldId, characterId);
            const profile = DataManager.getCharacterProfile(worldId, characterId);
            const inventory = InventoryManager.getItems(worldId, characterId);
            const age = TimeManager.getCharacterAge(worldId, characterId);

            return {
                id: character.id,
                name: character.name,
                isMain: character.isMain,
                avatar: character.avatar || '👤',
                age: age,
                base: profile?.base || {},
                baseProfile: character.baseProfile || {},
                dynamic: profile?.dynamic || {},
                stats: stats || {},
                inventory: inventory,
                relationships: character.relationships || {}
            };
        },

        getAllPanelsData(worldId) {
            const characters = DataManager.getCharacters(worldId);
            return characters.map(c => this.getPanelData(worldId, c.id));
        },

        renderCharacterCard(worldId, characterId) {
            const data = this.getPanelData(worldId, characterId);
            if (!data) return '';

            const healthColor = this._getStatColor(data.stats.health);
            const energyColor = this._getStatColor(data.stats.energy);
            const arousalColor = this._getStatColor(data.stats.arousal, true);
            const affectionColor = this._getStatColor(data.stats.affection);

            return `
                <div class="character-card" onclick="CharacterPanelManager.openPanel('${worldId}', '${characterId}')">
                    <div class="char-avatar">${data.avatar}</div>
                    <div class="char-name">${data.name}</div>
                    <div class="char-status">
                        <div class="stat-bar">
                            <span class="stat-label">❤️</span>
                            <div class="stat-track"><div class="stat-fill" style="width: ${data.stats.health || 0}%; background: ${healthColor}"></div></div>
                        </div>
                        <div class="stat-bar">
                            <span class="stat-label">⚡</span>
                            <div class="stat-track"><div class="stat-fill" style="width: ${data.stats.energy || 0}%; background: ${energyColor}"></div></div>
                        </div>
                        <div class="stat-bar">
                            <span class="stat-label">💕</span>
                            <div class="stat-track"><div class="stat-fill" style="width: ${data.stats.affection || 0}%; background: ${affectionColor}"></div></div>
                        </div>
                    </div>
                </div>
            `;
        },

        _getStatColor(value, reverse = false) {
            if (reverse) {
                if (value < 30) return '#4ade80';
                if (value < 70) return '#facc15';
                return '#ef4444';
            }
            if (value > 70) return '#4ade80';
            if (value > 30) return '#facc15';
            return '#ef4444';
        },

        openPanel(worldId, characterId) {
            const data = this.getPanelData(worldId, characterId);
            if (!data) return;

            const html = this._renderPanelFull(data);
            UIManager.showModal(html, { title: data.name, size: 'large' });
        },

        _renderPanelFull(data) {
            return `
                <div class="panel-full">
                    <div class="panel-header">
                        <span class="panel-avatar">${data.avatar}</span>
                        <div class="panel-basic">
                            <h2>${data.name}</h2>
                            <p>${data.isMain ? '主角' : '配角'} · ${data.age !== null ? data.age + '岁' : '年龄未知'} · ${data.baseProfile?.gender || '未设定'}</p>
                        </div>
                    </div>

                    <div class="panel-section">
                        <h3>角色设定</h3>
                        ${data.baseProfile?.appearance ? `<p><strong>外貌:</strong> ${data.baseProfile.appearance}</p>` : ''}
                        ${data.baseProfile?.personality ? `<p><strong>性格:</strong> ${data.baseProfile.personality}</p>` : ''}
                        ${data.baseProfile?.background ? `<p><strong>背景:</strong> ${data.baseProfile.background}</p>` : ''}
                        ${!data.baseProfile?.appearance && !data.baseProfile?.personality && !data.baseProfile?.background ? '<p>暂无详细设定</p>' : ''}
                    </div>

                    <div class="panel-section">
                        <h3>身体状态</h3>
                        <div class="stats-grid">
                            ${this._renderStatRow('❤️ 生命', data.stats.health, false)}
                            ${this._renderStatRow('⚡ 体力', data.stats.energy, false)}
                            ${this._renderStatRow('🔥 情欲', data.stats.arousal, true)}
                            ${this._renderStatRow('💕 好感', data.stats.affection, false)}
                            ${data.baseProfile?.gender === '男性' ? this._renderStatRow('💜 勃起', data.stats.erection || 0, true) : ''}
                        </div>
                    </div>

                    <div class="panel-section">
                        <h3>当前状态</h3>
                        <p>${data.dynamic.currentStatus || '正常'}</p>
                        <p>心情: ${data.dynamic.mood || '未知'}</p>
                        <p>位置: ${data.dynamic.location || '未知'}</p>
                    </div>

                    <div class="panel-section">
                        <h3>色色状态</h3>
                        <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                            ${this._renderHentaiTag('发情', data.stats.arousal > 30)}
                            ${this._renderHentaiTag('欲望', data.stats.arousal > 50)}
                            ${this._renderHentaiTag('意乱情迷', data.stats.arousal > 70)}
                            ${this._renderHentaiTag('敏感', data.stats.arousal > 40)}
                            ${data.baseProfile?.gender === '男性' ? this._renderHentaiTag('勃起', (data.stats.erection || 0) > 50) : ''}
                            ${data.baseProfile?.gender === '男性' ? this._renderHentaiTag('坚硬', (data.stats.erection || 0) > 80) : ''}
                            ${this._renderHentaiTag('害羞', data.dynamic.mood?.includes('害羞'))}
                            ${this._renderHentaiTag('享受', data.dynamic.mood?.includes('享受'))}
                            ${this._renderHentaiTag('紧张', data.dynamic.mood?.includes('紧张'))}
                            ${this._renderHentaiTag('抗拒', data.dynamic.mood?.includes('抗拒'))}
                        </div>
                    </div>

                    <div class="panel-section">
                        <h3>物品 (${data.inventory.length})</h3>
                        ${data.inventory.length ? data.inventory.map(i => `
                            <div class="item-row">
                                <span>${i.icon || '📦'} ${i.name}</span>
                                ${i.durability !== undefined ? `<span>耐久: ${i.durability}/${i.maxDurability}</span>` : ''}
                            </div>
                        `).join('') : '<p>无物品</p>'}
                    </div>
                </div>
            `;
        },

        _renderStatRow(label, value, isReverse) {
            const color = this._getStatColor(value, isReverse);
            return `
                <div class="stat-row">
                    <span>${label}</span>
                    <div class="stat-bar-full">
                        <div class="stat-fill" style="width: ${value || 0}%; background: ${color}"></div>
                    </div>
                    <span>${value || 0}</span>
                </div>
            `;
        },

        _renderHentaiTag(label, active) {
            return `<span style="padding: 4px 12px; border-radius: 12px; font-size: 0.85rem; background: ${active ? '#f472b6' : '#374151'}; color: ${active ? 'white' : '#9ca3af'};">${label}</span>`;
        }
    };

    // =====================================================
    // 色色系统 - HentaiSystem (重点功能)
    // =====================================================

    const HentaiSystem = {
        settings: null,

        init(worldId) {
            this.settings = DataManager.getHentaiSettings(worldId);
            return this.settings;
        },

        isEnabled() {
            return this.settings?.enabled ?? true;
        },

        getIntensity() {
            return this.settings?.intensity ?? 50;
        },

        canGenerate(type) {
            if (!this.isEnabled()) return false;
            if (type === 'extreme' && !this.settings?.scenes?.extreme) return false;
            if (type === 'weird' && !this.settings?.scenes?.weird) return false;
            return this.settings?.scenes?.[type] ?? true;
        },

        generateScenePrompt(participants, context) {
            const intensity = this.getIntensity();
            const prompts = {
                dialogue: this._generateDialoguePrompt(participants, intensity),
               道具: this._generateItemPrompt(participants, intensity),
                action: this._generateActionPrompt(participants, intensity),
                body: this._generateBodyPrompt(participants, intensity),
                pose: this._generatePosePrompt(participants, intensity),
                location: this._generateLocationPrompt(intensity),
                style: this._generateStylePrompt(intensity)
            };

            let prompt = `你是一个创作型作家。请根据以下情境创作一段暧昧/色情描写。\n\n`;
            prompt += `参与者: ${participants.map(p => p.name).join('、')}\n`;
            prompt += `情境: ${context}\n`;
            prompt += `激烈程度: ${intensity}%\n\n`;

            const enabledTypes = Object.entries(this.settings?.scenes || {})
                .filter(([k, v]) => v && k !== 'extreme' && k !== 'weird')
                .map(([k]) => k);

            if (enabledTypes.length > 0) {
                prompt += `请包含以下元素:\n`;
                enabledTypes.forEach(type => {
                    if (prompts[type]) prompt += `- ${type}: ${prompts[type]}\n`;
                });
            }

            prompt += `\n要求:\n`;
            prompt += `1. 用细腻的文字描写身体接触和情感交流\n`;
            prompt += `2. 通过对话、动作、心理描写营造氛围\n`;
            prompt += `3. 根据激烈程度调整描写深度\n`;
            prompt += `4. 不要出现不适内容\n`;
            prompt += `5. 保持文学性和美感\n`;
            prompt += `6. 字数根据激烈程度: ${this._getWordCount(intensity)}\n`;

            return prompt;
        },

        _generateDialogueParticipants(participants) {
            const types = ['调情', '告白', '请求', '赞美', '喘息', '撒娇'];
            return types[Math.floor(Math.random() * types.length)];
        },

        _generateDialoguePrompt(participants, intensity) {
            const type = this._generateDialogueParticipants(participants);
            const content = {
                low: `${participants[0].name}轻声对${participants[1]?.name || '对方'}说着甜蜜的话...`,
                medium: `两人互相调情，说着暧昧的话语...`,
                high: `${participants[0].name}用各种方式诱惑着对方...`
            };
            return content[intensity < 30 ? 'low' : intensity < 70 ? 'medium' : 'high'];
        },

        _generateItemPrompt(participants, intensity) {
            const items = [
                '按摩棒', '跳蛋', '蜡烛', '丝带', '眼罩', '手铐', '羽毛',
                '冰块', '红酒', '巧克力', '奶油', '草莓'
            ];
            if (intensity < 30) return '使用一些增添情趣的小道具...';
            const selected = items.slice(0, Math.ceil(intensity / 20));
            return `使用道具: ${selected.join('、')}`;
        },

        _generateActionPrompt(participants, intensity) {
            const low = ['牵手', '拥抱', '轻吻', '抚摸头发', '耳语'];
            const medium = ['亲吻', '爱抚', '脱衣', '抚摩', '拥抱'];
            const high = ['各种亲密接触', '深入交流', '激情缠绵'];

            let actions;
            if (intensity < 30) actions = low;
            else if (intensity < 70) actions = medium;
            else actions = high;

            return `动作: ${actions[Math.floor(Math.random() * actions.length)]}`;
        },

        _generateBodyPrompt(participants, intensity) {
            const parts = {
                low: ['手指', '手掌', '嘴唇'],
                medium: ['颈部', '耳垂', '肩膀', '腰部'],
                high: ['全身', '敏感部位', '私密处']
            };
            const level = intensity < 30 ? 'low' : intensity < 70 ? 'medium' : 'high';
            return `接触部位: ${parts[level].join('、')}`;
        },

        _generatePosePrompt(participants, intensity) {
            const poses = {
                low: ['面对面', '依偎', '拥抱'],
                medium: ['壁咚', '推倒', '公主抱'],
                high: ['各种姿势', '由浅入深', '变化万千']
            };
            const level = intensity < 30 ? 'low' : intensity < 70 ? 'medium' : 'high';
            return `姿势: ${poses[level][Math.floor(Math.random() * poses[level].length)]}`;
        },

        _generateLocationPrompt(intensity) {
            const locations = [
                '卧室', '浴室', '客厅', '厨房', '阳台', '书房',
                '花园', '车内', '酒店', '沙滩', '森林'
            ];
            const count = Math.ceil(intensity / 25);
            return `场景: ${locations.slice(0, count).join('、')}`;
        },

        _generateStylePrompt(intensity) {
            const styles = {
                low: '清新甜蜜',
                medium: '暧昧旖旎',
                high: '激情火热'
            };
            return `风格: ${styles[intensity < 30 ? 'low' : intensity < 70 ? 'medium' : 'high']}`;
        },

        _getWordCount(intensity) {
            if (intensity < 30) return '300-500字';
            if (intensity < 60) return '500-800字';
            if (intensity < 80) return '800-1200字';
            return '1200-2000字';
        },

        updateSettings(worldId, newSettings) {
            this.settings = { ...this.settings, ...newSettings };
            DataManager.saveHentaiSettings(worldId, this.settings);
        },

        renderSettingsPanel(worldId) {
            this.init(worldId);
            const s = this.settings;

            return `
                <div class="hentai-settings">
                    <div class="setting-section collapsed">
                        <h4>
                            基础设置
                            <button class="toggle-btn" onclick="var p=this.parentElement.parentElement;p.classList.toggle('collapsed');this.textContent=p.classList.contains('collapsed')?'展开':'收起'">展开</button>
                        </h4>
                        <div class="setting-content">
                            <div class="setting-row">
                                <label>启用成人内容</label>
                                <input type="checkbox" ${s.enabled ? 'checked' : ''} onchange="HentaiSystem.toggleEnabled('${worldId}', this.checked)">
                            </div>

                            <div class="setting-row">
                                <label>激烈程度: ${s.intensity}%</label>
                                <input type="range" min="0" max="100" value="${s.intensity}"
                                    onchange="HentaiSystem.updateIntensity('${worldId}', this.value)">
                            </div>

                            <div class="setting-row">
                                <label>多样性: ${s.variety}%</label>
                                <input type="range" min="0" max="100" value="${s.variety}"
                                    onchange="HentaiSystem.updateVariety('${worldId}', this.value)">
                            </div>
                        </div>
                    </div>

                    <div class="setting-section collapsed">
                        <h4>
                            内容选项
                            <button class="toggle-btn" onclick="var p=this.parentElement.parentElement;p.classList.toggle('collapsed');this.textContent=p.classList.contains('collapsed')?'展开':'收起'">展开</button>
                        </h4>
                        <div class="setting-content">
                            ${this._renderSceneOption('dialogue', '对话调情', worldId)}
                            ${this._renderSceneOption('道具', '道具互动', worldId)}
                            ${this._renderSceneOption('action', '动作描写', worldId)}
                            ${this._renderSceneOption('body', '身体接触', worldId)}
                            ${this._renderSceneOption('pose', '姿势体位', worldId)}
                            ${this._renderSceneOption('location', '场景选择', worldId)}
                            ${this._renderSceneOption('style', '性爱风格', worldId)}
                        </div>
                    </div>

                    <div class="setting-section collapsed warning">
                        <h4>
                            ⚠️ 高级选项
                            <button class="toggle-btn" onclick="var p=this.parentElement.parentElement;p.classList.toggle('collapsed');this.textContent=p.classList.contains('collapsed')?'展开':'收起'">展开</button>
                        </h4>
                        <div class="setting-content">
                            ${this._renderSceneOption('extreme', '重口内容', worldId)}
                            ${this._renderSceneOption('weird', '猎奇内容', worldId)}
                        </div>
                    </div>
                </div>
            `;
        },

        _renderSceneOption(key, label, worldId) {
            const checked = this.settings?.scenes?.[key] ?? true;
            return `
                <div class="scene-option">
                    <label>${label}</label>
                    <input type="checkbox" ${checked ? 'checked' : ''}
                        onchange="HentaiSystem.toggleScene('${worldId}', '${key}', this.checked)">
                </div>
            `;
        },

        toggleEnabled(worldId, enabled) {
            this.settings.enabled = enabled;
            DataManager.saveHentaiSettings(worldId, this.settings);
        },

        updateIntensity(worldId, value) {
            this.settings.intensity = parseInt(value);
            DataManager.saveHentaiSettings(worldId, this.settings);
        },

        updateVariety(worldId, value) {
            this.settings.variety = parseInt(value);
            DataManager.saveHentaiSettings(worldId, this.settings);
        },

        toggleScene(worldId, key, value) {
            this.settings.scenes = this.settings.scenes || {};
            this.settings.scenes[key] = value;
            DataManager.saveHentaiSettings(worldId, this.settings);
        }
    };

    // =====================================================
    // 故事引擎 - StoryEngine
    // =====================================================

    const StoryEngine = {
        worldId: null,
        currentStory: null,
        currentSceneIndex: 0,

        init(worldId) {
            this.worldId = worldId;
            DataManager.init(worldId);
            this._loadCurrent();
        },

        async startNew(config) {
            const world = DataManager.getWorld(this.worldId);
            const previousStories = DataManager.getStories(this.worldId, 3); // 获取最近3个故事
            
            // 提取历史故事的摘要和关键信息
            const historyContext = previousStories.map((story, index) => {
                return {
                    id: story.id,
                    summary: story.summary,
                    mainCharacters: story.mainCharacters,
                    keyEvents: story.keyEvents,
                    endTime: story.endTime
                };
            });

            this.currentStory = {
                id: generateId(),
                worldId: this.worldId,
                startTime: new Date().toISOString(),
                endTime: null,
                summary: '',
                mainCharacters: config.mainCharacters || [],
                keyEvents: [],
                choices: [],
                scenes: [],
                mode: world?.settings?.mode || '互动',
                maxTokens: config.maxTokens || 2000,
                historyContext: historyContext.slice(0, 2) // 只保存最近2个故事的上下文
            };

            const firstScene = await this._generateFirstScene(config, historyContext);
            this.currentStory.scenes.push(firstScene);
            this.currentSceneIndex = 0;
            
            await this._updateCharacterStatsFromStory(firstScene.content);
            
            DataManager.saveCurrentStory(this.worldId, this.currentStory);
            return this.currentStory;
        },

        async _generateFirstScene(config, historyContext) {
            const mainChars = DataManager.getMainCharacters(this.worldId);
            const world = DataManager.getWorld(this.worldId);
            const goals = GoalManager.getGoals(this.worldId);
            const isNovelMode = this.currentStory.mode === '小说';

            let prompt = `你是一个专业的小说作家。请为以下世界观创作一个引人入胜的故事开头，要与历史剧情连贯。\n\n`;
            prompt += `世界名称: ${world?.name || '未知世界'}\n`;
            prompt += `世界观: ${world?.worldview || world?.background || '这是一个自定义世界'}\n`;
            prompt += `设定: ${world?.settings?.tone || '中性'}\n\n`;

            if (historyContext && historyContext.length > 0) {
                prompt += `【历史剧情摘要】:\n`;
                historyContext.forEach((story, index) => {
                    if (story.summary) {
                        prompt += `${index + 1}. ${story.summary}\n`;
                    }
                });
                prompt += `\n`;
            }

            if (goals && goals.length > 0) {
                prompt += `【当前目标】:\n`;
                goals.filter(g => g.status === 'active').forEach(g => {
                    prompt += `- ${g.name}: ${g.description || ''} (${g.progress || 0}/${g.target || 1})\n`;
                });
                prompt += `\n`;
            }

            prompt += `【主角详细介绍】:\n`;
            mainChars.forEach((char, idx) => {
                prompt += `\n主角${idx + 1}: ${char.name}\n`;
                prompt += `性别: ${char.baseProfile?.gender || '未设定'}\n`;
                prompt += `年龄: ${char.baseProfile?.age || '未设定'}\n`;
                prompt += `外貌: ${char.baseProfile?.appearance || '未设定'}\n`;
                prompt += `性格: ${char.baseProfile?.personality || '未设定'}\n`;
                prompt += `背景: ${char.baseProfile?.background || '未设定'}\n`;
            });
            prompt += `\n`;

            const wordCount = isNovelMode ? '800-1200' : '200-400';
            prompt += `请创作故事开头，要求:\n`;
            prompt += `1. ${wordCount}字\n`;
            prompt += `2. 与历史剧情保持连贯，延续之前的故事线\n`;
            prompt += `3. 设定场景和人物\n`;
            prompt += `4. 结尾必须提供4个选项，每个选项单独一行，格式如下：\n`;
            prompt += `选择1: 和郑灵珑打招呼\n`;
            prompt += `选择2: 去找吴小婉\n`;
            prompt += `选择3: 观察周围环境\n`;
            prompt += `选择4: 思考下一步行动\n`;
            prompt += `5. 可以适当加入暧昧情节\n`;

            const response = await window.miniAI?.call?.(prompt, { temperature: 0.8, maxTokens: isNovelMode ? 2000 : 800 }) || '故事开始...';
            
            console.log('AI返回内容:', response);
            const choices = this._parseChoices(response);
            console.log('解析的选项:', choices);

            return {
                id: generateId(),
                storyId: this.currentStory.id,
                time: TimeManager.getTime(this.worldId).timestamp,
                content: response,
                choices: choices,
                characters: mainChars.map(c => c.id),
                location: '待设定',
                mood: '待设定'
            };
        },

        _parseChoices(content) {
            const choices = [];
            const usedTexts = new Set();
            
            const regexPatterns = [
                /选择1[:：]\s*(.+)/gi,
                /选择2[:：]\s*(.+)/gi,
                /选择3[:：]\s*(.+)/gi,
                /选择4[:：]\s*(.+)/gi,
                /选项1[:：]\s*(.+)/gi,
                /选项2[:：]\s*(.+)/gi,
                /选项3[:：]\s*(.+)/gi,
                /选项4[:：]\s*(.+)/gi,
                /1[.、]\s*(.+)/gi,
                /2[.、]\s*(.+)/gi,
                /3[.、]\s*(.+)/gi,
                /4[.、]\s*(.+)/gi
            ];
            
            for (const pattern of regexPatterns) {
                const matches = content.match(pattern);
                if (matches) {
                    for (const match of matches) {
                        const text = match.replace(/^(选择|选项|\d+[.、])\s*[:：]?\s*/i, '').trim();
                        if (text && text.length > 1 && text.length < 40 && !usedTexts.has(text)) {
                            choices.push({ id: generateId(), text: text });
                            usedTexts.add(text);
                        }
                    }
                }
            }

            if (choices.length < 2) {
                const allLines = content.split('\n');
                const shortLines = allLines.filter(line => {
                    const t = line.trim();
                    return t.length >= 4 && t.length <= 30 && !t.endsWith('...') && !t.endsWith('。');
                });
                
                for (const line of shortLines.slice(-8)) {
                    if (choices.length >= 4) break;
                    const text = line.trim();
                    if (!usedTexts.has(text)) {
                        choices.push({ id: generateId(), text: text });
                        usedTexts.add(text);
                    }
                }
            }

            if (choices.length === 0) {
                choices.push(
                    { id: generateId(), text: '继续探索' },
                    { id: generateId(), text: '与角色互动' },
                    { id: generateId(), text: '休息整顿' },
                    { id: generateId(), text: '发起挑战' }
                );
            }

            console.log('解析选项 - 结果:', choices);
            
            return choices.slice(0, 4);
        },

        async continue(userChoice) {
            if (!this.currentStory) return null;

            this.currentStory.choices.push({
                sceneIndex: this.currentSceneIndex,
                choice: userChoice,
                timestamp: new Date().toISOString()
            });

            const prompt = this._buildContinuationPrompt(userChoice);
            const isNovelMode = this.currentStory.mode === '小说';
            const response = await window.miniAI?.call?.(prompt, {
                temperature: 0.8,
                maxTokens: isNovelMode ? (this.currentStory.maxTokens || 2000) : 600
            }) || '故事继续...';

            const newScene = {
                id: generateId(),
                storyId: this.currentStory.id,
                time: TimeManager.getTime(this.worldId).timestamp,
                content: response,
                choices: this._parseChoices(response),
                characters: this._selectCharactersForScene(),
                location: '待设定',
                mood: '待设定'
            };

            this.currentStory.scenes.push(newScene);
            this.currentSceneIndex++;
            
            await this._updateCharacterStatsFromStory(response);
            
            DataManager.saveCurrentStory(this.worldId, this.currentStory);

            return newScene;
        },

        async _updateCharacterStatsFromStory(storyContent) {
            const mainChars = DataManager.getMainCharacters(this.worldId);
            if (mainChars.length === 0) return;

            const charNames = mainChars.map(c => c.name).join('、');
            
            const statusPrompt = `根据以下故事内容，分析角色状态变化。如果角色之间有互动或亲密度提升，请输出状态更新。

故事内容：
${storyContent}

角色：${charNames}

请以JSON格式输出每个角色的状态变化（如果没有变化则输出null）：
{
  "角色名": {
    "affectionChange": 数字（-10到10，正数表示好感增加）,
    "arousalChange": 数字（0到20，情欲变化）,
    "energyChange": 数字（-10到10，体力变化）,
    "status": "状态描述，如：开心、害羞、生气、疲惫、发情、欲望、意乱情迷、享受、紧张、抗拒等",
    "erection": 数字（0到100，只用于男性角色，表示勃起程度）
  }
}

只输出JSON，不要其他文字。如果没有角色互动，输出：{}`;

            try {
                const statusResponse = await window.miniAI?.call?.(statusPrompt, { temperature: 0.3, maxTokens: 500 });
                
                let statusData = {};
                try {
                    const jsonMatch = statusResponse.match(/\{[\s\S]*\}/);
                    if (jsonMatch) {
                        statusData = JSON.parse(jsonMatch[0]);
                    }
                } catch (e) {
                    console.log('解析角色状态失败:', e);
                }

                mainChars.forEach(char => {
                    const status = statusData[char.name];
                    if (status) {
                        const currentStats = DataManager.getCharacterStats(this.worldId, char.id) || {
                            health: 100,
                            energy: 100,
                            arousal: 0,
                            affection: 50,
                            erection: 0
                        };

                        if (status.affectionChange) {
                            currentStats.affection = Math.max(0, Math.min(100, currentStats.affection + status.affectionChange));
                        }
                        if (status.arousalChange) {
                            currentStats.arousal = Math.max(0, Math.min(100, currentStats.arousal + status.arousalChange));
                        }
                        if (status.energyChange) {
                            currentStats.energy = Math.max(0, Math.min(100, currentStats.energy + status.energyChange));
                        }
                        if (status.erection !== undefined && status.erection !== null) {
                            currentStats.erection = Math.max(0, Math.min(100, status.erection));
                        }

                        DataManager.updateCharacterStats(this.worldId, char.id, currentStats);

                        if (status.status) {
                            const profile = DataManager.getCharacterProfile(this.worldId, char.id) || {};
                            profile.dynamic = profile.dynamic || {};
                            profile.dynamic.mood = status.status;
                            DataManager.saveCharacterProfile(this.worldId, char.id, profile);
                        }
                    }
                });
                
                console.log('角色状态已更新:', statusData);
            } catch (e) {
                console.log('更新角色状态失败:', e);
            }
        },

        _buildContinuationPrompt(userChoice) {
            const currentScene = this.currentStory.scenes[this.currentSceneIndex];
            const world = DataManager.getWorld(this.worldId);
            const previousSummary = DataManager.getStorySummary(this.worldId);
            const mainChars = DataManager.getMainCharacters(this.worldId);
            const goals = GoalManager.getGoals(this.worldId);
            const isNovelMode = this.currentStory.mode === '小说';

            let prompt = `你是一个专业的小说作家。请根据用户的选择继续故事。\n\n`;
            prompt += `世界设定: ${world?.worldview || world?.background || ''}\n`;
            prompt += `故事模式: ${isNovelMode ? '小说模式' : '互动模式'}\n\n`;

            if (goals && goals.length > 0) {
                prompt += `【当前目标】:\n`;
                goals.filter(g => g.status === 'active').forEach(g => {
                    prompt += `- ${g.name}: ${g.description || ''} (${g.progress || 0}/${g.target || 1})\n`;
                });
                prompt += `\n`;
            }

            prompt += `【主角详细介绍】:\n`;
            mainChars.forEach((char, idx) => {
                prompt += `\n主角${idx + 1}: ${char.name}\n`;
                prompt += `性别: ${char.baseProfile?.gender || '未设定'}\n`;
                prompt += `年龄: ${char.baseProfile?.age || '未设定'}\n`;
                prompt += `外貌: ${char.baseProfile?.appearance || '未设定'}\n`;
                prompt += `性格: ${char.baseProfile?.personality || '未设定'}\n`;
                prompt += `背景: ${char.baseProfile?.background || '未设定'}\n`;
            });
            prompt += `\n`;

            if (previousSummary.length > 0) {
                prompt += `已发生的故事:\n${previousSummary[0].summary}\n\n`;
            }

            prompt += `最新情节:\n${currentScene.content}\n\n`;
            prompt += `用户选择: ${userChoice}\n\n`;

            const wordCount = isNovelMode ? (this.currentStory.maxTokens || 2000) : 300;

            prompt += `请继续故事，要求:\n`;
            prompt += `1. 字数: ${isNovelMode ? wordCount + '字左右' : wordCount + '-500字'}\n`;
            prompt += `2. 保持剧情连贯\n`;
            prompt += `3. ${isNovelMode ? '输出大量剧情，用户少量参与' : '输出简短剧情，侧重用户与角色互动'}\n`;
            prompt += `4. 结尾必须提供4个选项，每个选项单独一行，格式如下：\n`;
            prompt += `选择1: 和角色对话\n`;
            prompt += `选择2: 探索周围\n`;
            prompt += `选择3: 使用物品\n`;
            prompt += `选择4: 休息整顿\n`;

            return prompt;
        },

        _selectCharactersForScene() {
            const allChars = DataManager.getCharacters(this.worldId);
            const mainChars = allChars.filter(c => c.isMain);
            const selected = [];

            const count = Math.min(Math.ceil(mainChars.length * 0.7), 4);
            const shuffled = [...mainChars].sort(() => Math.random() - 0.5);

            for (let i = 0; i < count; i++) {
                if (TimeManager.isCharacterActive(this.worldId, shuffled[i].id)) {
                    selected.push(shuffled[i].id);
                }
            }

            return selected;
        },

        async generateHentaiScene(participants, context) {
            const world = DataManager.getWorld(this.worldId);
            HentaiSystem.init(this.worldId);

            if (!HentaiSystem.isEnabled()) {
                return { content: '成人内容已禁用', choices: [] };
            }

            const prompt = HentaiSystem.generateScenePrompt(participants, context);
            const response = await window.miniAI?.call?.(prompt, {
                temperature: 0.9,
                maxTokens: 2000
            }) || '场景生成中...';

            participants.forEach(p => {
                DataManager.updateCharacterStat(this.worldId, p.id, 'arousal',
                    Math.min(100, (DataManager.getCharacterStats(this.worldId, p.id)?.arousal || 0) + 20));
            });

            return {
                content: response,
                choices: [
                    { id: generateId(), text: '继续温存' },
                    { id: generateId(), text: '换个姿势' },
                    { id: generateId(), text: '结束互动' }
                ]
            };
        },

        async end() {
            if (!this.currentStory) return;

            this.currentStory.endTime = new Date().toISOString();
            await this._generateSummary();

            DataManager.saveStoryToHistory(this.worldId, this.currentStory);
            DataManager.saveCurrentStory(this.worldId, null);

            const result = deepClone(this.currentStory);
            this.currentStory = null;
            this.currentSceneIndex = 0;

            return result;
        },

        async _generateSummary() {
            if (!this.currentStory || this.currentStory.scenes.length === 0) return;

            const content = this.currentStory.scenes.map(s => s.content).join('\n\n');

            const prompt = `请为以下故事生成一个简要摘要，包括：
1. 故事开头（50字）
2. 关键事件（列出3-5个）
3. 角色发展

故事内容：
${content}`;

            try {
                const response = await window.miniAI?.call?.(prompt, {
                    temperature: 0.5,
                    maxTokens: 500
                });
                this.currentStory.summary = response || '故事结束';
            } catch (e) {
                this.currentStory.summary = '故事结束';
            }
        },

        _loadCurrent() {
            this.currentStory = DataManager.getCurrentStory(this.worldId);
            if (this.currentStory) {
                this.currentSceneIndex = this.currentStory.scenes.length - 1;
            }
        },

        getCurrent() {
            return this.currentStory;
        },

        getCurrentScene() {
            if (this.currentStory && this.currentStory.scenes[this.currentSceneIndex]) {
                return this.currentStory.scenes[this.currentSceneIndex];
            }
            return null;
        },

        async connectToPrevious() {
            const stories = DataManager.getStories(this.worldId, 1);
            if (stories.length > 0) {
                return stories[0].summary;
            }
            return '';
        }
    };

    // =====================================================
    // UI管理器 - UIManager
    // =====================================================

    const UIManager = {
        showModal(content, options = {}) {
            const overlay = document.createElement('div');
            overlay.className = 'modal-overlay';
            overlay.onclick = (e) => {
                if (e.target === overlay) this.closeModal();
            };

            const modal = document.createElement('div');
            modal.className = 'modal-content';
            if (options.size === 'large') modal.classList.add('modal-large');

            modal.innerHTML = `
                <div class="modal-header">
                    <h3>${options.title || '提示'}</h3>
                    <button class="modal-close" onclick="UIManager.closeModal()">×</button>
                </div>
                <div class="modal-body">${content}</div>
            `;

            overlay.appendChild(modal);
            document.body.appendChild(overlay);
            setTimeout(() => overlay.classList.add('active'), 10);
        },

        closeModal() {
            const overlay = document.querySelector('.modal-overlay');
            if (overlay) {
                overlay.classList.remove('active');
                setTimeout(() => overlay.remove(), 300);
            }
        },

        showNotification(message, type = 'info') {
            const notif = document.createElement('div');
            notif.className = `notification notification-${type}`;
            notif.textContent = message;
            document.body.appendChild(notif);
            setTimeout(() => notif.classList.add('active'), 10);
            setTimeout(() => {
                notif.classList.remove('active');
                setTimeout(() => notif.remove(), 300);
            }, 3000);
        },

        showInSidebar(content) {
            const sidebar = document.getElementById('sidebar-content');
            if (sidebar) {
                sidebar.innerHTML = content;
            }
        },

        showInPanel(content, options) {
            const panel = document.querySelector(options.selector);
            if (panel) {
                panel.innerHTML = content;
            }
        }
    };

    // =====================================================
    // 色色系统 V2 - 增强版（重点功能）
    // =====================================================

    const HentaiSystemV2 = {
        settings: null,
        history: [],
        usedCombinations: [],

        init(worldId) {
            this.settings = DataManager.getHentaiSettings(worldId) || this._getDefaultSettings();
            this._loadHistory(worldId);
            return this.settings;
        },

        _getDefaultSettings() {
            return {
                enabled: true,
                intensity: 50,
                variety: 80,
                scenes: {
                    dialogue: true,
                    道具: true,
                    action: true,
                    body: true,
                    pose: true,
                    location: true,
                    style: true,
                    extreme: false,
                    weird: false
                }
            };
        },

        _loadHistory(worldId) {
            const key = `hentaiHistory_${worldId}`;
            const data = localStorage.getItem(key);
            if (data) {
                const parsed = JSON.parse(data);
                this.history = parsed.history || [];
                this.usedCombinations = parsed.usedCombinations || [];
            }
        },

        _saveHistory(worldId) {
            const key = `hentaiHistory_${worldId}`;
            localStorage.setItem(key, JSON.stringify({
                history: this.history.slice(-100),
                usedCombinations: this.usedCombinations.slice(-500)
            }));
        },

        // ==================== 大规模日常物品库 ====================
        // 各类日常物品与色情用途的关联

        itemPools: {
            // 食物类 - 可食用、可涂抹
            foods: [
                { name: '草莓', icon: '🍓', desc: '柔软的果实，适合轻咬', erotic: '用舌尖轻轻舔舐' },
                { name: '巧克力', icon: '🍫', desc: '甜蜜融化，涂抹全身', erotic: '融化的巧克力涂抹在身体上' },
                { name: '奶油', icon: '🧁', desc: '绵密柔软，可涂抹', erotic: '将奶油涂抹在敏感部位' },
                { name: '蜂蜜', icon: '🍯', desc: '黏稠甜蜜，触感特别', erotic: '蜂蜜的黏稠感带来刺激' },
                { name: '冰淇淋', icon: '🍦', desc: '冰凉甜美，温度反差', erotic: '冰凉的触感接触火热的身体' },
                { name: '香蕉', icon: '🍌', desc: '形状特殊，用途多样', erotic: '曲线带来的联想' },
                { name: '葡萄', icon: '🍇', desc: '小巧多汁，适合游戏', erotic: '用嘴传递的乐趣' },
                { name: '西瓜', icon: '🍉', desc: '清凉多汁，夏日必备', erotic: '水分带来的湿润感' },
                { name: '牛奶', icon: '🥛', desc: '白色液体，柔和触感', erotic: '牛奶浴的诱惑' },
                { name: '红酒', icon: '🍷', desc: '微醺氛围，液体流动', erotic: '红酒涂抹后舔舐' },
                { name: '果酱', icon: '🫙', desc: '浓稠甜蜜，颜色诱人', erotic: '彩色果酱的视觉刺激' },
                { name: '布丁', icon: '🍮', desc: 'Q弹嫩滑，入口即化', erotic: '布丁的触感联想' },
                { name: '棉花糖', icon: '🍡', desc: '柔软蓬松，轻盈触感', erotic: '轻抚的痒感' },
                { name: '坚果', icon: '🥜', desc: '坚硬外壳，内部柔软', erotic: '对比的触感' },
                { name: '糖果', icon: '🍬', desc: '甜蜜味道，小巧可爱', erotic: '含在嘴里的联想' },
                { name: '酸奶', icon: '🥛', desc: '浓稠乳白，肠道健康', erotic: '清洁与护理' },
                { name: '蛋黄酱', icon: '🫙', desc: '乳白浓稠，润滑效果', erotic: '特殊的润滑剂' },
                { name: '辣椒', icon: '🌶️', desc: '火热刺激，痛感快感', erotic: '辣感与快感的混合' },
                { name: '冰块', icon: '🧊', desc: '冰冷坚硬，温度反差', erotic: '冰火两重天的刺激' },
                { name: '柠檬', icon: '🍋', desc: '酸涩清新，汁液丰富', erotic: '酸涩带来的敏感' }
            ],

            // 家居用品类
            homeItems: [
                { name: '枕头', icon: '🛏️', desc: '柔软支撑，可用可枕', erotic: '压制的快感' },
                { name: '床单', icon: '🛏️', desc: '丝滑棉质，肌肤之亲', erotic: '摩擦的舒适感' },
                { name: '毛巾', icon: '🧖', desc: '吸水面料，柔软亲肤', erotic: '擦拭与包裹' },
                { name: '窗帘', icon: '🪟', desc: '遮蔽隐私，薄纱诱惑', erotic: '若隐若现的诱惑' },
                { name: '沙发', icon: '🛋️', desc: '柔软弹性，多种姿势', erotic: '客厅的私密空间' },
                { name: '椅子', icon: '🪑', desc: '支撑牢固，可坐可趴', erotic: '椅子上的花样' },
                { name: '桌子', icon: '🪵', desc: '平面坚硬，支撑稳定', erotic: '各种高度的姿势' },
                { name: '衣柜', icon: '🚪', desc: '封闭空间，隐藏秘密', erotic: '衣柜里的秘密' },
                { name: '镜子', icon: '🪞', desc: '反射影像，自我观赏', erotic: '镜中自赏的刺激' },
                { name: '台灯', icon: '💡', desc: '灯光照明，氛围营造', erotic: '昏黄灯光的暧昧' },
                { name: '风扇', icon: '🌀', desc: '凉风习习，触感微凉', erotic: '风带来全身的颤动' },
                { name: '空调遥控', icon: '❄️', desc: '温度调节，冷热交替', erotic: '空调房的诱惑' },
                { name: '书架', icon: '📚', desc: '高耸稳固，可攀可扶', erotic: '知识与欲望的结合' },
                { name: '花盆', icon: '🪴', desc: '植物绿植，自然气息', erotic: '花香与体香的混合' },
                { name: '地毯', icon: '🧶', desc: '柔软绒毛，地面舒适', erotic: '地毯上的亲密' },
                { name: '抱枕', icon: '🧸', desc: '柔软可抱，多姿多彩', erotic: '拥抱的替代品' },
                { name: '衣架', icon: '👗', desc: '悬挂物品，金属质感', erotic: '束缚的联想' },
                { name: '鞋柜', icon: '👠', desc: '存放鞋子，空间利用', erotic: '高跟鞋的诱惑' },
                { name: '浴室门', icon: '🚿', desc: '隔离空间，私密场所', erotic: '浴室的诱惑' },
                { name: '厨房台面', icon: '🍳', desc: '光滑平面，冰冷坚硬', erotic: '厨房的花样' }
            ],

            // 情趣用品类
            sexToys: [
                { name: '按摩棒', icon: '🔌', desc: '震动按摩，多档调速', erotic: '最基础的快感工具' },
                { name: '跳蛋', icon: '🥚', desc: '小巧便携，远程控制', erotic: '隐藏的刺激' },
                { name: '振动棒', icon: '🔋', desc: '深入探索，多种模式', erotic: '专业快感' },
                { name: '飞机杯', icon: '🥛', desc: '男性专用，模拟真实', erotic: '自动化的乐趣' },
                { name: '乳夹', icon: '🧷', desc: '夹住敏感，轻拉提扯', erotic: '疼痛的快感' },
                { name: '眼罩', icon: '👓', desc: '遮蔽视线，增强感知', erotic: '失明的刺激' },
                { name: '手铐', icon: '⛓️', desc: '束缚工具，控制自由', erotic: '被支配的感觉' },
                { name: '丝带', icon: '🎀', desc: '柔软捆绑，视觉诱惑', erotic: '温柔的束缚' },
                { name: '羽毛', icon: '🪶', desc: '轻轻扫过，瘙痒难耐', erotic: '全身的痒感' },
                { name: '蜡烛', icon: '🕯️', desc: '烛光晚餐，滴蜡游戏', erotic: '热蜡的刺激' },
                { name: '冰块模具', icon: '🧊', desc: '自制冰块，形状多样', erotic: '冰的多种形态' },
                { name: '口球', icon: '⚪', desc: '塞口玩具，禁止说话', erotic: '不能说话的屈辱' },
                { name: '项圈', icon: '🐕', desc: '宠物项圈，支配象征', erotic: '主人的标记' },
                { name: '尾巴', icon: '🐱', desc: '可爱尾巴，宠物扮演', erotic: '可爱诱惑' },
                { name: '胶衣', icon: '👙', desc: '紧身包裹，完全覆盖', erotic: '橡胶的质感' },
                { name: '贞操带', icon: '🔒', desc: '锁住欲望，控制释放', erotic: '禁欲的折磨' },
                { name: '拉珠', icon: '📿', desc: '串珠设计，渐进深入', erotic: '逐步升级的刺激' },
                { name: '假阳具', icon: '🔧', desc: '仿真设计，多种尺寸', erotic: '各种尺寸的选择' },
                { name: '肛塞', icon: '🔺', desc: '后庭开发，多种形态', erotic: '后庭的探索' },
                { name: '吸盘', icon: '🪄', desc: '吸附表面，多处可用', erotic: '各种场景的应用' }
            ],

            // 化妆品类
            cosmetics: [
                { name: '口红', icon: '💄', desc: '鲜艳颜色，涂抹身体', erotic: '在身体上留下痕迹' },
                { name: '指甲油', icon: '💅', desc: '指尖色彩，视觉诱惑', erotic: '手指的延伸' },
                { name: '香水', icon: '🧴', desc: '芬芳气味，嗅觉刺激', erotic: '体香的增强' },
                { name: '身体乳', icon: '🧴', desc: '滋润肌肤，柔软触感', erotic: '全身的抚摸' },
                { name: '面膜', icon: '🥸', desc: '覆盖面部，护理肌肤', erotic: '面膜后的诱惑' },
                { name: '睫毛膏', icon: '🪮', desc: '浓密睫毛，大眼效果', erotic: '眼神的诱惑' },
                { name: '眼线笔', icon: '✏️', desc: '勾勒眼线，电力十足', erotic: '眼线的性感' },
                { name: '腮红', icon: '🌸', desc: '粉嫩脸颊，害羞红晕', erotic: '自然的红晕' },
                { name: '发蜡', icon: '🧴', desc: '定型造型，湿发诱惑', erotic: '凌乱的性感' },
                { name: '剃须泡沫', icon: '🪒', desc: '白色泡沫，剃毛护理', erotic: '光滑的皮肤' },
                { name: '润肤油', icon: '🫒', desc: '油性质地，润滑效果', erotic: '油滑的触感' },
                { name: '痱子粉', icon: '🧴', desc: '爽身干爽，婴儿触感', erotic: '干爽的舒适' },
                { name: '护手霜', icon: '🖐️', desc: '柔软双手，细腻触感', erotic: '手部的重要性' },
                { name: '发圈', icon: '🎀', desc: '扎头发用，弹性绳索', erotic: '束缚的联想' },
                { name: '发夹', icon: '🧷', desc: '金属发夹，尖锐物品', erotic: '轻微的疼痛' }
            ],

            // 电器类
            appliances: [
                { name: '吹风机', icon: '💨', desc: '热风凉风，温度可控', erotic: '风带来全身颤动' },
                { name: '电动牙刷', icon: '🪥', desc: '震动模式，敏感部位', erotic: '高频率的震动' },
                { name: '按摩仪', icon: '🔌', desc: '多档力度，穴位按摩', erotic: '专业的按摩' },
                { name: '小风扇', icon: '🌀', desc: '随身凉风，电池供电', erotic: '持续的微风' },
                { name: '台灯', icon: '💡', desc: '调节亮度，暖光氛围', erotic: '昏黄的浪漫' },
                { name: '音箱', icon: '🔊', desc: '播放音乐，营造氛围', erotic: '音乐催情' },
                { name: '电脑', icon: '💻', desc: '屏幕显示，远程视频', erotic: '视频互动' },
                { name: '手机', icon: '📱', desc: '通讯工具，远程控制', erotic: '远程的刺激' },
                { name: '充电宝', icon: '🔋', desc: '供电设备，持续动力', erotic: '持久的动力' },
                { name: '数据线', icon: '🔌', desc: '线材柔软，可弯可直', erotic: '线材的用途' },
                { name: '耳机', icon: '🎧', desc: '听觉享受，私密音乐', erotic: '专属的音乐' },
                { name: '冰箱', icon: '🧊', desc: '冷藏空间，冷饮存放', erotic: '冰箱里的秘密' },
                { name: '微波炉', icon: '📟', desc: '加热食物，快速便捷', erotic: '加热的联想' },
                { name: '挂钟', icon: '🕐', desc: '时间显示，计时工具', erotic: '计时的play' },
                { name: '电暖器', icon: '🔥', desc: '温暖发热，寒冬必备', erotic: '温暖的环境' }
            ],

            // 服饰配件类
            clothing: [
                { name: '丝袜', icon: '👙', desc: '薄透材质，修饰腿型', erotic: '若有若无的诱惑' },
                { name: '高跟鞋', icon: '👠', desc: '增高提臀，优雅性感', erotic: '完美的曲线' },
                { name: '胸罩', icon: '👙', desc: '承托胸部，蕾丝花边', erotic: '半遮半掩' },
                { name: '内裤', icon: '🩲', desc: '私密遮蔽，棉质蕾丝', erotic: '最后的防线' },
                { name: '吊带袜', icon: '👗', desc: '袜带设计，诱惑加倍', erotic: '大腿的诱惑' },
                { name: '睡裙', icon: '👗', desc: '轻薄材质，居家性感', erotic: '睡衣的诱惑' },
                { name: '旗袍', icon: '👘', desc: '东方韵味，侧开叉设计', erotic: '开叉的联想' },
                { name: '泳装', icon: '👙', desc: '包裹身体，泳池海边', erotic: '湿身的诱惑' },
                { name: '制服', icon: '👔', desc: '职业装束，教师护士', erotic: '角色扮演' },
                { name: '皮衣', icon: '🧥', desc: '皮质面料，酷炫性感', erotic: '野性的诱惑' },
                { name: '围裙', icon: '👨‍🍳', desc: '厨房用品，裸露设计', erotic: '厨房诱惑' },
                { name: '手套', icon: '🧤', desc: '手部装饰，薄纱皮质', erotic: '触摸的隔阂' },
                { name: '帽子', icon: '🎩', desc: '头饰搭配，增添气质', erotic: '气质的改变' },
                { name: '领带', icon: '👔', desc: '正式配件，束缚用途', erotic: '领带的束缚' },
                { name: '脚链', icon: '⛓️', desc: '脚部装饰，铃铛作响', erotic: '声音的诱惑' }
            ],

            // 户外用品
            outdoor: [
                { name: '帐篷', icon: '⛺', desc: '野外遮蔽，私密空间', erotic: '露营的夜晚' },
                { name: '野餐垫', icon: '🧺', desc: '草坪柔软，户外亲密', erotic: '大自然的亲密' },
                { name: '泳镜', icon: '🥽', desc: '防水护目，水下世界', erotic: '水下的视觉' },
                { name: '救生圈', icon: '🦺', desc: '环形漂浮，支撑用途', erotic: '水中的支撑' },
                { name: '沙滩巾', icon: '🏖️', desc: '沙上铺设，吸水速干', erotic: '沙滩的浪漫' },
                { name: '遮阳伞', icon: '⛱️', desc: '遮阳挡光，私密空间', erotic: '伞下的秘密' },
                { name: '自行车', icon: '🚲', desc: '骑行工具，车上姿势', erotic: '自行车的姿势' },
                { name: '汽车', icon: '🚗', desc: '移动空间，私密场所', erotic: '车震的刺激' },
                { name: '电梯', icon: '🚅', desc: '狭小空间，短暂密闭', erotic: '电梯里的刺激' },
                { name: '楼梯', icon: '🪜', desc: '台阶层叠，俯视视角', erotic: '楼梯间的偷情' }
            ],

            // 办公用品
            office: [
                { name: '订书机', icon: '📎', desc: '金属材质，钉合纸张', erotic: '订书针的联想' },
                { name: '回形针', icon: '📌', desc: '弯曲金属，形状多样', erotic: '曲线的用途' },
                { name: '胶带', icon: '🩹', desc: '透明粘性，包裹缠绕', erotic: '胶带的束缚' },
                { name: '计算器', icon: '🔢', desc: '按键操作，数字输入', erotic: '按键的联想' },
                { name: '钢笔', icon: '🖊️', desc: '金属笔尖，书写工具', erotic: '书写的联想' },
                { name: '剪刀', icon: '✂️', desc: '剪切工具，锋利边缘', erotic: '剪开的刺激' },
                { name: '文件夹', icon: '📁', desc: '整理归档，金属夹子', erotic: '夹子的用途' },
                { name: '白板笔', icon: '🖍️', desc: '彩色笔墨，可擦可写', erotic: '在身体上书写' },
                { name: '印章', icon: '🔴', desc: '印泥红色，盖章留痕', erotic: '留下的痕迹' },
                { name: '便利贴', icon: '📝', desc: '小小纸片，留言提醒', erotic: '留言的调情' }
            ],

            // 特殊物品
            special: [
                { name: '扑克牌', icon: '🃏', desc: '纸牌游戏，输赢惩罚', erotic: '惩罚游戏' },
                { name: '骰子', icon: '🎲', desc: '随机点数，决定命运', erotic: '命运的安排' },
                { name: '气球', icon: '🎈', desc: '充气玩具，彩色多样', erotic: '气球的用途' },
                { name: '彩带', icon: '🎊', desc: '庆祝用品，柔软飘带', erotic: '捆绑的装饰' },
                { name: '喷雪罐', icon: '❄️', desc: '白色泡沫，喷射游戏', erotic: '白色的浪漫' },
                { name: '彩弹', icon: '🔫', desc: '彩色颜料，互相射击', erotic: '色彩的印记' },
                { name: '相机', icon: '📷', desc: '拍摄留念，定格瞬间', erotic: '拍照的诱惑' },
                { name: '手机支架', icon: '📱', desc: '固定设备，解放双手', erotic: '录像的便利' },
                { name: 'LED灯串', icon: '💡', desc: '小灯闪烁，浪漫氛围', erotic: '闪烁的浪漫' },
                { name: '香薰蜡烛', icon: '🕯️', desc: '芳香怡人，烛光摇曳', erotic: '香气的催情' }
            ]
        },

        // ==================== 身体部位库 ====================
        bodyParts: {
            头部: ['头发', '耳朵', '脸颊', '嘴唇', '舌头', '牙齿', '下巴', '脖子', '呼吸', '气息'],
            上身: ['肩膀', '手臂', '手', '手指', '胸口', '乳房', '乳头', '后背', '腰部', '肚脐'],
            下身: ['臀部', '大腿', '膝盖', '小腿', '脚', '脚趾', '私处', '阴部', '肛门', '会阴'],
            特殊: ['颈部', '腋下', '肚脐周围', '大腿内侧', '膝盖窝', '耳垂', '手指关节', '手腕']
        },

        // ==================== 性爱姿势库 ====================
        poses: {
            传统式: ['传教士', '后入式', '侧入式', '坐姿', '站姿', '站式', '骑乘', '69式', '对面式', '背后环抱'],
            进阶式: ['火车便当', '水下式', '椅子上', '桌面上', '墙边', '窗台', '楼梯', '浴室', '厨房', '阳台'],
            特殊性: ['观音坐莲', '老汉推车', '隔山取火', '老树盘根', '海枯石烂', '天塌地陷', '双龙出海', '毒龙钻', '千斤压顶', '倒挂金钩'],
            情趣式: ['捆绑式', '蒙眼式', '乳胶衣', '角色扮演', '主仆式', '惩罚式', 'cosplay', 'OL装', '女仆装', '制服诱惑']
        },

        // ==================== 性爱场景库 ====================
        locations: {
            室内: ['卧室', '客厅', '浴室', '厨房', '书房', '阳台', '衣帽间', '储藏室', '地下室', '阁楼'],
            公共场所: ['酒店', '民宿', '办公室', '教室', '图书馆', '餐厅', '咖啡厅', '商场', '电影院', 'KTV'],
            户外: ['公园', '沙滩', '游泳池', '海边', '山顶', '树林', '草地', '河边', '温泉', '营地'],
            特殊: ['电梯', '车内', '火车', '飞机', '船上', '帐篷', '吊床', '秋千', '吊椅', '按摩床']
        },

        // ==================== 性爱风格库 ====================
        styles: {
            温柔: ['缓慢轻柔', '循序渐进', '爱抚为主', '甜蜜耳语', '互相亲吻', '全身抚摸', '耐心引导', '细腻体贴'],
            激烈: ['狂野奔放', '用力冲刺', '快速激烈', '占有欲强', '粗暴一些', '尽情释放', '忘我投入', '激情四射'],
            浪漫: ['烛光晚餐', '花瓣铺床', '音乐相伴', '红酒助兴', '深情对视', '慢慢来', '注重氛围', '甜蜜告白'],
            暧昧: ['调情逗趣', '欲拒还迎', '言语挑逗', '轻薄试探', '故意拖延', '制造悬念', '欲擒故纵', '脸红心跳'],
            特殊性: ['角色扮演', '主人奴隶', '惩罚游戏', '命令服从', '羞耻play', '言语羞辱', '支配控制', '臣服屈服']
        },

        // ==================== 动作库 ====================
        actions: {
            抚摸: ['轻轻抚摸', '用力揉捏', '缓慢滑过', '画圈抚摸', '轻拍', '抓握', '按压', '摩擦'],
            亲吻: ['轻吻', '深吻', '舌吻', '亲吻耳朵', '亲吻脖子', '亲吻胸口', '亲吻腹部', '亲吻大腿'],
            舔舐: ['轻舔', '舌舔', '吸吮', '轻咬', '用舌头画圈', '慢慢品味', '轻轻扫过', '深入探索'],
            爱抚: ['全身爱抚', '敏感部位爱抚', '用手探索', '用手指', '用手掌', '用头发', '用嘴唇', '用舌头'],
            技巧: ['上下移动', '前后摩擦', '旋转', '抽插', '深入', '浅出', '节奏变化', '力量变化']
        },

        // ==================== 对话题材库 ====================
        dialogues: {
            调情: ['你真美', '我想要你', '给我', '舒服吗', '喜欢我这样吗', '叫出来', '说爱我', '求我'],
            喘息: ['啊', '嗯', '好舒服', '不要停', '再来', '好深', '要到了', '去了'],
            撒娇: ['不要嘛', '再陪我', '再來一次', '爱我', '抱抱', '亲亲', '举高高', '要抱抱'],
            命令: ['躺下', '张开', '翘起来', '不要动', '叫声主人', '求我', '给我舔', '听话'],
            赞美: ['你好紧', '好湿', '好棒', '好美', '好可爱', '好性感', '好会吸', '好会夹']
        },

        // ==================== 重口内容 ====================
        extreme: {
            角色扮演: ['护士', '教师', '警察', 'OL', '女仆', '空姐', '动漫角色', '游戏角色'],
            特殊性癖: ['sm', '捆绑', '滴蜡', '鞭打', '乳交', '足交', '颜射', '口爆', '内射', '潮吹'],
            多人: ['3p', '4p', '交换', '群p', '车轮战'],
            场所: ['公共场合', '偷情', '偷窥', '被偷看', ' exhibitionism', 'voyeurism']
        },

        // ==================== 猎奇内容（来自爱好.txt和玩法1.0.json） ====================
        weird: {
            特殊玩法: ['异物', '水果插入', '蔬菜', '瓶子', '玩具', '膨胀', 'fisting', 'multiple', '尿道异物', '尿道扩张', '尿道饮用', '乳交', '榨精', '爆肛', '肛门拓印', '阴唇拓印', '阴道拔河', '胸部瓷器印花', '肛门收缩', '双阴道', '双阴茎', '阴茎变长', '阴道吸吮', '透明肛塞', '发光肛塞', '大型肛塞', '尾巴肛塞', '坐脸放屁', '坐脸排尿', '坐脸排便', '粪便涂抹', '舔粪便', '尿液浇灌', '辣椒水涂抹', '芥末肛门', '电流刺激', '滚烫蜡油', '玻璃刮肛门', '蚂蚁叮咬', '蛇缠绕', '精液浸泡', '进肚条', '下蛋喂食'],
            极端: ['严重sm', '失禁', '排泄', '排便', '呕吐', '窒息', '放逐', '药物', '手术', '舔肛', '肛塞', '透明肚子', '身体互换', '精神控制', '洗脑', '非自愿', '催眠', '记忆丧失'],
            其他: ['人外', '触手', '重毛', '扶她', '马屌', '半人马', '阿黑颜', '巨乳', '乳摇', '乳汁', '挤奶', '吞精', '奶油阴道', '假阴茎口罩', '肛塞外出', '炮机性爱', '蛋入'],
            公众场合: ['露出', '露阴癖', '公众场合隐性性交', '人前隐性性交', '公共场所露阴蒂', '公共场所露阴茎', '公共场所肛交', '公共场所口交', '公共场所手淫', '公共场所尿交', '公共场所群交', '公共场所舔阴蒂', '公共场所舔肛门', '公共场所脚碰', '公共场所脚碰阴蒂', '公共场所震动', '电影院爱抚', '电影院震动', '图书馆做爱', '飞机厕所', '酒店走廊', '厕所做爱', '电梯做爱'],
            外出: ['开大车', '开迷你车', '跳蛋外出', '震动内裤', '肛塞外出', '发光肛塞外出', '购物跳蛋', '公交震动', '地铁刺激'],
            特殊装饰: ['裸体围裙', '情趣内衣', '情趣内衣做家务', '紧身衣做爱', '透明胸罩', '乳胶衣', '丝袜', '吊带袜', '制服诱惑', '角色扮演', '主人奴隶', '命令服从', '羞耻play', '言语羞辱', '支配控制', '臣服屈服'],
            体液: ['汗水', '乳汁', '乳汁喂养', '乳汁涂抹', '乳汁肛门', '乳汁舔肛门', '尿液', '尿交', '坐脸排尿', '尿液浇灌', '精液', '吞精', '精液涂抹', '精液浸泡'],
            特殊刺激: ['舔阴', '口交', '肛交', '乳交', '足交', '颜射', '口爆', '潮吹', '前列腺', '女性射精', '多重高潮', '持续刺激']
        },

        // ==================== 完整标签系统（来自标签.json） ====================
        // 轻度：基本性爱、正常姿势、角色扮演、轻微SM
        lightTags: [
            '内射', '外射', '中出', '口交', '深喉', '颜射', '口内射精', '乳头', '阴唇', '阴蒂', 
            '阴茎', '龟头', '勃起', '潮吹', '自慰', '相互自慰', '自慰指导', '传教士式', '后入式', 
            '女上位', '侧入式', '从背后', '揉捏', '抚摸', '抽插', '撞击', '摩擦', '脖颈亲吻', 
            '耳后轻咬', '腋下爱抚', '大腿内侧抚摸', '脚裸抚摸', '护士play', '女仆play', '学生制服play', 
            '警察play', '主仆play', '丝袜play', '围裙play', '裸体系围裙', '蕾丝play', '振动器play', 
            '跳蛋play', '按摩棒play', '胸部露出', '阴部露出', '阴蒂露出', '龟头露出', '乳头露出', 
            '阴唇张开', '阴部开放', '肛门开放', '乳头开放', '丝袜', '膝袜', '裤袜', '连裤袜', 
            'cosplay', '水手服', '赤脚', '女仆装', '高潮', '高潮表情', '喘息', '喊叫', '呻吟', 
            '娇喘', '湿润', '润滑油', '高潮体验', '痉挛', '熟女', '少女', '萝莉', '正太', '纯情', 
            '温柔', '浪漫', '甜蜜', '爱抚', '亲吻', '拥抱', '轻咬', '抚摸', '按摩', '温柔插入', 
            '缓慢抽插', '轻声细语', '温柔爱抚', '轻柔触摸', '温柔亲吻', '缓慢进入'
        ],

        // 中度：肛交、足交、束缚、调教、公共场所
        mediumTags: [
            '肛交', '肛门', '足交', '足舔', '脚交', '乳头刺激', '阴蒂刺激', 'G点刺激', '手指插入', 
            '口舌服务', '乳房舔弄', '阴蒂舔弄', '肛门刺激', '阴部刺激', '龟头刺激', '肛塞露出', 
            '口球play', '肛门塞', '手铐', '脚镣', '眼罩', '绳子', '束缚', '调教', '性教育', 
            '性训练', '性游戏', '性开发', '办公室性爱', '会议室play', '电梯性爱', '健身房play', 
            '图书馆性爱', '厨房性爱', '餐桌play', '沙发性爱', '浴室play', '浴缸性爱', '公园性爱', 
            '森林play', '海滩性爱', '野外性爱', '月光性爱', '悬浮床', '振动器', '跳蛋', 'dildo', 
            '按摩棒', '口枷', '多重高潮', '连续高潮', '射精控制', '性爱道具', '日常生活道具性爱', 
            '甜品按摩油', '蕾丝女仆装', '棉质白丝袜', '半透明内衣', '性感围裙', '黑色皮质女仆装', 
            '乳头硬直', '阴蒂硬直', '龟头硬直', '阴部润滑', '肛门润滑', '乳头润滑', '阴蒂润滑', 
            '龟头润滑', '精液罐', '恋物', '足恋', '乳头恋', '阴部恋', '臀部恋', '颜射恋', '巨根', 
            '巨乳', '贫乳', '萝莉巨乳', '傲娇', '病娇', '羞耻', '占有欲', '隐忍', '腹黑', '伪娘', 
            '秀吉', '扶他', '精灵', '天使', '恶魔', '人鱼', '吸血鬼'
        ],

        // 重度：SM、特殊性癖、兽人与魔物
        heavyTags: [
            '鞭打', '皮鞭', '滴蜡', '蜜蜡', '蜡烛', '电击', '高级束缚', '锁链', '悬吊', '乳头夹', 
            '拳交', '灌肠', '肛门训练', '重度撞击', '重度羞辱', '公开羞辱', '宠物扮演', '便器游戏', 
            '尿道栓', '公共场合自慰', '山顶play', '田野性爱', '大屌萌妹', '多屌', '性变态', '变身', 
            '性改造', '失神高潮', '持续高潮', '连续射精', '多次射精', '大量射精', '射精表情', '射精量', 
            '射精距离', '射精角度', '射精速度', '射精温度', '射精粘度', '射精颜色', '射精气味', 
            '射精味道', '爱液量', '爱液粘度', '爱液颜色', '爱液气味', '爱液味道', '乳头颜色', '乳头大小', 
            '乳头形状', '乳头敏感', '乳头反应', '阴唇颜色', '阴唇大小', '阴唇形状', '阴唇敏感', '阴唇反应', 
            '阴蒂颜色', '阴蒂大小', '阴蒂形状', '阴蒂敏感', '阴蒂反应', '龟头颜色', '龟头大小', '龟头形状', 
            '龟头敏感', '龟头反应', '阴茎颜色', '阴茎大小', '阴茎形状', '阴茎敏感', '阴茎反应', '肛门颜色', 
            '肛门形状', '肛门敏感', '肛门反应', '乳头周围', '阴唇周围', '阴蒂周围', '龟头周围', '阴茎周围', 
            '肛门周围', '兽人', '龙族', '魔物娘', '透明人', '巨人', '小人', '一寸法师', '巨人族', '小人族', 
            '矮人', '哥布林'
        ],

        // 极端：排泄、兽交、强奸、精神控制
        extremeTags: [
            '黄金淋浴', '粪便游戏', '排便', '大便', '放屁', '极端角色扮演', '食器系女子', '极端玩具', 
            '精液交换', '性转', '食物插入', '水果插入', '触手', '异种交', '魔物交', '兽交', '机器人', 
            '怀孕', '生产', '哺乳', '母乳', '乳汁', '鼻钉', '唇钉', '舌钉', '乳头钉', '阴部钉', '肛门钉', 
            '极端羞辱', '公开暴露', '公共场合性交', '多人轮奸', '群交', '乱伦', '近亲性交', '兽奸', '人兽交', 
            '恋童', '儿童性游戏', '强奸', '强制性交', '暴力性交', '虐待', '性虐待', '肉体虐待', '精神虐待', 
            '酷刑', '性酷刑', '阉割', '生殖器虐待', '肛门扩张', '阴道扩张', '尿道插入', '膀胱插入', '子宫插入', 
            '脑控', '精神控制', '药物控制', '催眠', '性奴隶', '奴隶训练', '性奴调教', '永久标记', '纹身', 
            '刺青', '烙印', '身体改造', '生殖器改造', '乳房改造', '阴部改造', '肛门改造', '极端变性', 
            '性别转换', '身体交换', '意识交换', '灵魂交换', '多重人格', '分裂人格', '精神分裂', '幻觉', 
            '妄想', '精神错乱'
        ],

        // ==================== 输出风格系统（来自输出风格.txt） ====================
        outputStyle: {
            // 身份定义
            identities: {
                daily: '日常生活的观察者 - 敏锐捕捉细微动作、不完美细节和多感官瞬间，营造真实沉浸感',
                erotic: '感官体验的描绘者 - 直白大胆描绘最原始、最直接的感官体验，让读者看到颜色、闻到气味、听到声音、感受到触觉',
                narrative: '叙事工程师 - 确保叙事结构坚实生动，关注动作序列、角色反应、内心感受、声音层次和事后状态',
                creator: '自由与束缚的舞者 - 在自由发挥与系统框架间优雅舞蹈，将数值、特质自然融入描写'
            },
            
            // 词汇选择
            vocabulary: {
                bodyParts: ['淫水', '阴茎', '阴道', '阴蒂', '肛门', '精液', '阴唇', '龟头', '睾丸', '乳房', '乳头', '臀部', '舌头', '手指'],
                fluids: ['淫水', '精液', '尿液', '汗水', '乳汁', '口水'],
                actions: ['抽插', '插入', '舔舐', '吸吮', '揉捏', '抚摸', '爱抚', '摩擦', '撞击', '冲刺', '吞吐', '套弄']
            },

            // 感官描写
            senses: {
                visual: ['乳房晃动幅度', '淫水光润度', '龟头青筋', '阴唇颜色变化', '皮肤泛红程度', '身体起伏'],
                auditory: ['呻吟音调变化', '肉体撞击频率', '唾液吞咽声', '振动器嗡嗡声', '喘息声', '尖叫'],
                tactile: ['皮肤温度差异', '阴道收缩强度', '肛门紧致感', '乳头硬度', '肌肉紧绷程度', '汗水滑落'],
                olfactory: ['体液腥甜', '汗液咸香', '精液麝香', '淫水酸香', '香水混合体味'],
                gustatory: ['精液的咸苦味', '淫水的酸咸味', '肛门的屎臭味', '汗液的咸味', '尿液的骚味']
            },

            // 身体反应
            bodyReactions: {
                breathing: ['呼吸变得粗重嘶哑', '胸部剧烈起伏', '喘息不止', '屏住呼吸'],
                genitals: ['乳头挺立发硬', '阴道内壁皱褶夹紧阴茎', '阴蒂因刺激而肿胀发亮', '肛门括约肌有节奏收缩', '睾丸向上收紧贴近身体'],
                muscles: ['背部肌肉因快感紧绷', '手指因用力关节发白', '脚趾因高潮蜷缩', '全身皮肤因兴奋泛红', '身体微微颤抖']
            },

            // 对话风格
            dialogue: {
                explicit: ['操我', '快一点', '好深', '再用力', '要射了', '插死我', '肛门好涨', '阴蒂好痒', '不要停', '给我', '好舒服', '爱你'],
                gentle: ['轻一点', '慢点', '抱抱', '亲亲', '好痒', '讨厌', '不要这样', '怕怕'],
                dominant: ['躺好', '不许动', '叫声主人', '求我', '听话', '屁股翘起来', '张开腿']
            },

            // 动作描写创新
            innovativeActions: {
                insertion: ['阴茎以螺旋式轨迹缓慢插入', '阴茎以蛇形游动方式深入', '阴茎以脉冲式节奏抽插'],
                fingers: ['手指采用波浪式抽插', '手指呈梳子状分开', '手指画圈探索'],
                tongue: ['舌头用螺旋式技巧', '舌头点状刺激', '舌头画圈混合技巧'],
                hips: ['臀部以8字形摆动', '臀部圆形扭动', '臀部前后大幅度摆动'],
                combined: ['手脚并用', '身体角度调整', '互动式共振', '环境利用', '道具辅助']
            },

            // 情感表达
            emotions: ['羞耻感与快感交织', '征服欲的满足', '被控制的屈辱感与快感混合', '公开场合的紧张感', '背德感的刺激'],

            // 节奏控制
            rhythm: ['缓慢前戏', '逐渐加快', '激烈高潮', '最终爆发', '事后温存'],

            // 细节放大
            details: ['龟头前端的马眼流出透明液体', '阴唇因兴奋而肿胀张开', '阴蒂因刺激而变大变硬', '肛门周围的肌肉因紧张而收缩', '睾丸因即将射精而变得紧绷'],

            // 对比描写
            contrasts: ['纯洁外表与放荡行为', '公共场合紧张与私密放纵', '平时温柔与性交粗暴', '羞耻表情与放荡动作']
        },

        // ==================== 玩法关键词库（来自玩法1.0.json） ====================
        playStyles: [
            { word: '摇晃', play: '巨乳乳摇', trigger: '摇晃', desc: '女性乳房晃动，增加视觉刺激' },
            { word: '家务', play: '穿戴情趣内衣做家务', trigger: '家务', desc: '穿着情趣内衣做家务，随时被对方打扰' },
            { word: '做饭', play: '裸体围裙做饭', trigger: '做饭', desc: '穿裸体围裙在厨房做饭，互相爱抚' },
            { word: '游泳', play: '人鱼性爱', trigger: '游泳', desc: '变成人鱼在水中做爱，享受浮力感' },
            { word: '独处', play: '私人场所全裸', trigger: '独处', desc: '在只有两人的私人场所全裸活动' },
            { word: '电影', play: '全裸看片', trigger: '电影', desc: '在家全裸观看色情电影，增加刺激感' },
            { word: '花园', play: '花园全裸', trigger: '花园', desc: '在私人花园全裸活动，享受户外自由' },
            { word: '翅膀', play: '精灵性爱', trigger: '翅膀', desc: '变成有翼精灵，用魔法翅膀增加性爱姿势' },
            { word: '羽毛', play: '羽毛挑逗', trigger: '羽毛', desc: '用羽毛轻轻挑逗对方的阴蒂和肛门' },
            { word: '玫瑰', play: '玫瑰摩擦', trigger: '玫瑰', desc: '用玫瑰花蕾轻轻摩擦对方的阴蒂' },
            { word: '花瓣', play: '花瓣做爱', trigger: '花瓣', desc: '用花瓣铺满床，在花瓣上做爱' },
            { word: '按摩', play: '精油按摩', trigger: '按摩', desc: '用香草精油轻轻按摩对方的阴蒂和肛门' },
            { word: '帐篷', play: '萤火虫帐篷', trigger: '帐篷', desc: '在萤火虫围绕的帐篷里做爱，浪漫氛围' },
            { word: '棉花糖', play: '棉花糖擦拭', trigger: '棉花糖', desc: '用棉花糖轻轻擦拭对方的阴蒂和肛门，然后吃掉' },
            { word: '星空', play: '屋顶做爱', trigger: '星空', desc: '在星空下的屋顶上做爱，享受开阔感' },
            { word: '扇子', play: '羽毛扇挑逗', trigger: '扇子', desc: '用羽毛扇轻轻扇动对方的私密部位' },
            { word: '温泉', play: '温泉做爱', trigger: '温泉', desc: '在温泉中做爱，享受温暖的水流' },
            { word: '紧身衣', play: '紧身衣做爱', trigger: '紧身衣', desc: '女性穿紧身衣凸显乳房曲线，然后做爱' },
            { word: '胸罩', play: '透明胸罩', trigger: '胸罩', desc: '女性穿透明胸罩若隐若现，然后做爱' },
            { word: '巧克力', play: '巧克力涂抹', trigger: '巧克力', desc: '用巧克力酱轻轻涂抹对方的乳房，然后舔食' },
            { word: '洗澡', play: '花瓣浴做爱', trigger: '洗澡', desc: '在花瓣浴中做爱，享受浪漫氛围' },
            { word: '围巾', play: '丝绸捆绑', trigger: '围巾', desc: '用丝绸围巾轻轻捆绑对方的双手，增加刺激' },
            { word: '音乐', play: '音乐做爱', trigger: '音乐', desc: '在音乐中做爱，随着节奏摆动身体' },
            { word: '蜡烛', play: '香薰蜡烛', trigger: '蜡烛', desc: '用香薰蜡烛的温暖蜡油轻轻滴在对方的乳房上' },
            { word: '樱桃', play: '樱桃塞入', trigger: '樱桃', desc: '用樱桃塞进阴道或肛门，然后吃掉' },
            { word: '印章', play: '肛门拓印', trigger: '印章', desc: '在肛门处拓印，留下印记' },
            { word: '印记', play: '阴唇拓印', trigger: '印记', desc: '在阴唇处拓印，留下印记' },
            { word: '奶油', play: '奶油阴道', trigger: '奶油', desc: '奶油挤入阴道，然后舔干净' },
            { word: '玩具', play: '跳蛋外出', trigger: '玩具', desc: '男女都塞入跳蛋，互相拿遥控器外出' },
            { word: '骑马', play: '半人马性交', trigger: '骑马', desc: '半人马（男）与女性性交' },
            { word: '测量', play: '进肚条', trigger: '测量', desc: '肚子上画刻度尺，测量插入深度' },
            { word: '透明', play: '透明肛塞', trigger: '透明', desc: '使用透明肛塞，可观察内部' },
            { word: '看穿', play: '透明肚子', trigger: '看穿', desc: '肚子透明，可以看见子宫、阴道' },
            { word: '下蛋', play: '生蛋喂食', trigger: '下蛋', desc: '变成有翼族生蛋，做给对象吃' },
            { word: '内裤', play: '震动内裤', trigger: '内裤', desc: '穿戴震动内裤外出，遥控器由对方控制' },
            { word: '蜂蜜', play: '蜂蜜涂抹', trigger: '蜂蜜', desc: '用蜂蜜涂抹对方私密部位然后舔食' },
            { word: '电影院', play: '电影院爱抚', trigger: '电影院', desc: '在电影院用手互相爱抚' },
            { word: '阳台', play: '阳台做爱', trigger: '阳台', desc: '在阳台上做爱，享受户外自由感' },
            { word: '购物', play: '购物跳蛋', trigger: '购物', desc: '穿戴遥控跳蛋去购物，由对方控制' },
            { word: '电梯', play: '电梯做爱', trigger: '电梯', desc: '在电梯中快速做爱，享受时间紧迫的刺激' },
            { word: '双倍', play: '双阴茎', trigger: '双倍', desc: '用魔法药水让男性拥有双阴茎，同时满足女性' },
            { word: '变长', play: '阴茎变长', trigger: '变长', desc: '用魔法药水让男性阴茎能变长变短' },
            { word: '互换', play: '身体互换', trigger: '互换', desc: '用魔法药水让男女身体互换，体验不同角色' },
            { word: '双洞', play: '双阴道', trigger: '双洞', desc: '用魔法药水让女性拥有双阴道' },
            { word: '吸吮', play: '阴道吸吮', trigger: '吸吮', desc: '用魔法药水让女性阴道能自动吸吮' },
            { word: '香蕉', play: '香蕉玩具', trigger: '香蕉', desc: '用香蕉作为性玩具，事后吃了' },
            { word: '黄瓜', play: '黄瓜玩具', trigger: '黄瓜', desc: '用黄瓜作为性玩具，事后做凉拌黄瓜' },
            { word: '胡萝卜', play: '胡萝卜玩具', trigger: '胡萝卜', desc: '用胡萝卜作为性玩具，事后做胡萝卜汤' },
            { word: '奶水', play: '乳汁喂养', trigger: '奶水', desc: '女性用乳汁喂养男性，同时进行性爱活动' },
            { word: '涂抹', play: '乳汁涂抹', trigger: '涂抹', desc: '女性用乳汁涂抹男性阴茎，然后进行口交' },
            { word: '草莓', play: '草莓酱涂抹', trigger: '草莓', desc: '用草莓酱轻轻涂抹对方的阴蒂，然后舔食' },
            { word: '放屁', play: '坐脸放屁', trigger: '放屁', desc: '坐在对方脸上放屁，增加刺激感' },
            { word: '尿尿', play: '坐脸排尿', trigger: '尿尿', desc: '坐在对方脸上排尿，增加刺激感' },
            { word: '外出', play: '肛塞外出', trigger: '外出', desc: '带着肛塞外出，增加刺激感' },
            { word: '口罩', play: '假阴茎口罩', trigger: '口罩', desc: '戴假阴茎口罩外出，增加刺激感' },
            { word: '脚', play: '公共场所脚碰', trigger: '脚', desc: '在公共场所用脚触碰对方私密部位' },
            { word: '震动', play: '公共场所震动', trigger: '震动', desc: '用小型遥控振动器在公共场所刺激对方' },
            { word: '发光', play: '发光肛塞', trigger: '发光', desc: '穿戴发光肛塞外出，增加视觉刺激' },
            { word: '牙刷', play: '牙刷肛门', trigger: '牙刷', desc: '用电动牙刷的震动功能刺激女性肛门' },
            { word: '后面', play: '震动肛门', trigger: '后面', desc: '用小型遥控振动器在公共场所刺激女性肛门' },
            { word: '收缩', play: '肛门收缩', trigger: '收缩', desc: '用魔法药水让女性肛门能自动收缩' },
            { word: '舌头', play: '公共场所舔阴蒂', trigger: '舌头', desc: '在公共场所用舌头舔对方阴蒂' },
            { word: '玻璃', play: '玻璃房做爱', trigger: '玻璃', desc: '在透明的玻璃房间里做爱，被伴侣观看' },
            { word: '进入', play: '乳汁肛门', trigger: '进入', desc: '女性用乳汁涂抹男性肛门，然后插入' },
            { word: '舔', play: '乳汁舔肛门', trigger: '舔', desc: '女性用乳汁涂抹自己的肛门，让男性舔食' },
            { word: '脱裤子', play: '公共场所露肛门', trigger: '脱裤子', desc: '在公共场所脱裤子露出肛门，只给对方看' },
            { word: '蜡', play: '蜡油滴阴肛', trigger: '蜡', desc: '用蜡烛蜡油滴在对方阴蒂和肛门上' },
            { word: '尿', play: '尿液浇灌', trigger: '尿', desc: '用尿液浇灌对方的阴蒂和肛门' },
            { word: '厕所', play: '厕所做爱', trigger: '厕所', desc: '在公共厕所的隔间里做爱' },
            { word: '尾巴', play: '尾巴肛塞', trigger: '尾巴', desc: '使用带有尾巴的肛塞，模仿动物行为' },
            { word: '机器', play: '炮机性爱', trigger: '机器', desc: '使用炮机进行性爱，增加刺激感' },
            { word: '图书馆', play: '图书馆做爱', trigger: '图书馆', desc: '在图书馆的角落做爱' },
            { word: '飞机', play: '飞机厕所', trigger: '飞机', desc: '在飞机的厕所里做爱' },
            { word: '酒店', play: '酒店走廊', trigger: '酒店', desc: '在酒店的走廊里做爱' },
            { word: '拉屎', play: '坐脸排便', trigger: '拉屎', desc: '坐在对方脸上排便，增加刺激感' },
            { word: '舔后面', play: '公共场所舔肛门', trigger: '舔后面', desc: '在公共场所用舌头舔对方肛门' },
            { word: '管道', play: '尿道饮用', trigger: '管道', desc: '通过膀胱运送饮品，用尿道饮用' },
            { word: '异物', play: '尿道异物', trigger: '异物', desc: '用尿道插入异物，增加刺激感' },
            { word: '屎', play: '粪便涂抹', trigger: '屎', desc: '用粪便涂抹对方阴蒂和肛门' },
            { word: '舔屎', play: '舔粪便', trigger: '舔屎', desc: '用舌头舔对方的粪便，增加刺激感' },
            { word: '后面做爱', play: '公共场所肛交', trigger: '后面做爱', desc: '在公共场所进行肛交' },
            { word: '口交', play: '公共场所口交', trigger: '口交', desc: '在公共场所进行口交' },
            { word: '露出', play: '公共场所露阴蒂', trigger: '露出', desc: '在公共场所露出阴蒂，让对方舔食' },
            { word: '大型', play: '大型肛塞', trigger: '大型', desc: '使用大型肛塞，增加肛门扩张感' },
            { word: '扩张', play: '尿道扩张', trigger: '扩张', desc: '使用尿道扩张器，增加尿道刺激感' },
            { word: '蜡滴', play: '肛门滴蜡', trigger: '蜡滴', desc: '用蜡烛蜡油滴在对方的肛门上' },
            { word: '辣椒', play: '辣椒水涂抹', trigger: '辣椒', desc: '用辣椒水涂抹对方的阴蒂和阴茎' },
            { word: '芥末', play: '芥末肛门', trigger: '芥末', desc: '用芥末涂抹对方的肛门，然后肛交' },
            { word: '电流', play: '电流刺激', trigger: '电流', desc: '用电流刺激对方的阴蒂和肛门' },
            { word: '滚烫', play: '滚烫蜡油', trigger: '滚烫', desc: '用滚烫的蜡油滴在对方的阴蒂和阴茎上' },
            { word: '多人', play: '公共场所群交', trigger: '多人', desc: '在公共场所进行群交' },
            { word: '精液', play: '精液涂抹', trigger: '精液', desc: '用精液涂抹对方的全身' },
            { word: '露出来', play: '公共场所露阴茎', trigger: '露出来', desc: '在公共场所露出阴茎，让对方舔食' },
            { word: '打飞机', play: '公共场所手淫', trigger: '打飞机', desc: '在公共场所进行手淫，让对方观看' },
            { word: '蚂蚁', play: '蚂蚁叮咬', trigger: '蚂蚁', desc: '用蚂蚁叮咬对方的阴蒂和阴茎' },
            { word: '蛇', play: '蛇缠绕', trigger: '蛇', desc: '用蛇缠绕对方的阴蒂和阴茎' },
            { word: '尿玩', play: '公共场所尿交', trigger: '尿玩', desc: '在公共场所进行尿交' },
            { word: '浸泡', play: '精液浸泡', trigger: '浸泡', desc: '用精液浸泡对方的阴蒂和肛门' }
        ],

        // ==================== 随机选择（避免重复） ====================

        getRandomItem(category) {
            const pool = this.itemPools[category];
            if (!pool || pool.length === 0) return null;

            const available = pool.filter(item => {
                return !this.usedCombinations.includes(`${category}:${item.name}`);
            });

            const usePool = available.length > 0 ? available : pool;
            const item = usePool[Math.floor(Math.random() * usePool.length)];

            this.usedCombinations.push(`${category}:${item.name}`);
            if (this.usedCombinations.length > 500) {
                this.usedCombinations = this.usedCombinations.slice(-400);
            }

            return item;
        },

        getRandomItems(category, count) {
            const items = [];
            const pool = [...(this.itemPools[category] || [])];
            
            for (let i = 0; i < count && pool.length > 0; i++) {
                const idx = Math.floor(Math.random() * pool.length);
                items.push(pool[idx]);
                pool.splice(idx, 1);
            }
            
            return items;
        },

        getRandomFromArray(arr) {
            if (!arr || arr.length === 0) return null;
            return arr[Math.floor(Math.random() * arr.length)];
        },

        getRandomMultiple(arr, count) {
            if (!arr || arr.length === 0) return [];
            const shuffled = [...arr].sort(() => Math.random() - 0.5);
            return shuffled.slice(0, Math.min(count, arr.length));
        },

        // ==================== 生成用户交互界面 ====================

        renderInteractionPanel(worldId, characters) {
            this.init(worldId);
            const s = this.settings;

            return `
                <div class="hentai-panel">
                    <div class="hentai-header">
                        <h3>🔞 亲密互动</h3>
                        <span class="hentai-intensity">激烈程度: ${s.intensity}%</span>
                    </div>

                    <div class="hentai-tabs">
                        <button class="hentai-tab active" onclick="HentaiSystemV2.switchTab('dialogue')">💬 对话</button>
                        <button class="hentai-tab" onclick="HentaiSystemV2.switchTab('item')">🎁 道具</button>
                        <button class="hentai-tab" onclick="HentaiSystemV2.switchTab('action')">👋 行动</button>
                        <button class="hentai-tab" onclick="HentaiSystemV2.switchTab('body')">💅 部位</button>
                        <button class="hentai-tab" onclick="HentaiSystemV2.switchTab('pose')">🧘 姿势</button>
                        <button class="hentai-tab" onclick="HentaiSystemV2.switchTab('location')">📍 场景</button>
                        <button class="hentai-tab" onclick="HentaiSystemV2.switchTab('style')">🎭 风格</button>
                        <button class="hentai-tab" onclick="HentaiSystemV2.switchTab('keyword')">🔑 玩法</button>
                        <button class="hentai-tab" onclick="HentaiSystemV2.switchTab('free')">✏️ 自由</button>
                    </div>

                    <div class="hentai-content" id="hentaiContent">
                        ${this._renderDialogueTab(characters)}
                    </div>

                    <div class="hentai-choices" id="hentaiChoices">
                        ${this._generateChoicesHTML()}
                    </div>

                    <div class="hentai-free-input">
                        <input type="text" id="hentaiFreeInput" placeholder="自定义输入你想做的事情..." />
                        <button onclick="HentaiSystemV2.submitFree()">发送</button>
                    </div>
                </div>
            `;
        },

        _renderDialogueTab(characters) {
            const options = this.dialogues;
            let html = '<div class="hentai-option-group">';
            html += '<h4>选择对话类型</h4>';
            html += '<div class="hentai-options">';
            
            for (const [type, dialogs] of Object.entries(options)) {
                html += `
                    <button class="hentai-option-btn" onclick="HentaiSystemV2.selectDialogue('${type}')">
                        <span class="option-icon">${this._getDialogueIcon(type)}</span>
                        <span class="option-text">${type}</span>
                    </button>
                `;
            }
            
            html += '</div></div>';
            return html;
        },

        _renderItemTab() {
            let html = '<div class="hentai-option-group">';
            html += '<h4>选择道具类别</h4>';
            html += '<div class="hentai-item-categories">';
            
            const categories = Object.keys(this.itemPools);
            for (const cat of categories) {
                const icon = this.itemPools[cat][0]?.icon || '📦';
                html += `
                    <button class="hentai-category-btn" onclick="HentaiSystemV2.selectItemCategory('${cat}')">
                        ${icon} ${cat}
                    </button>
                `;
            }
            
            html += '</div></div>';
            return html;
        },

        _renderBodyTab() {
            let html = '<div class="hentai-option-group">';
            html += '<h4>选择接触部位</h4>';
            html += '<div class="hentai-body-parts">';
            
            for (const [region, parts] of Object.entries(this.bodyParts)) {
                html += `<div class="body-region"><h5>${region}</h5>`;
                html += '<div class="body-parts">';
                
                for (const part of parts) {
                    html += `<button class="body-part-btn" onclick="HentaiSystemV2.selectBodyPart('${part}')">${part}</button>`;
                }
                
                html += '</div></div>';
            }
            
            html += '</div></div>';
            return html;
        },

        _renderPoseTab() {
            let html = '<div class="hentai-option-group">';
            html += '<h4>选择性爱姿势</h4>';
            html += '<div class="hentai-poses">';
            
            for (const [category, poses] of Object.entries(this.poses)) {
                html += `<div class="pose-category"><h5>${category}</h5>`;
                html += '<div class="pose-list">';
                
                for (const pose of poses) {
                    html += `<button class="pose-btn" onclick="HentaiSystemV2.selectPose('${pose}')">${pose}</button>`;
                }
                
                html += '</div></div>';
            }
            
            html += '</div></div>';
            return html;
        },

        _renderLocationTab() {
            let html = '<div class="hentai-option-group">';
            html += '<h4>选择性爱场景</h4>';
            html += '<div class="hentai-locations">';
            
            for (const [category, locations] of Object.entries(this.locations)) {
                html += `<div class="location-category"><h5>${category}</h5>`;
                html += '<div class="location-list">';
                
                for (const loc of locations) {
                    html += `<button class="location-btn" onclick="HentaiSystemV2.selectLocation('${loc}')">${loc}</button>`;
                }
                
                html += '</div></div>';
            }
            
            html += '</div></div>';
            return html;
        },

        _renderStyleTab() {
            let html = '<div class="hentai-option-group">';
            html += '<h4>选择性爱风格</h4>';
            html += '<div class="hentai-styles">';
            
            for (const [category, styles] of Object.entries(this.styles)) {
                html += `<div class="style-category"><h5>${category}</h5>`;
                html += '<div class="style-list">';
                
                for (const style of styles) {
                    html += `<button class="style-btn" onclick="HentaiSystemV2.selectStyle('${style}')">${style}</button>`;
                }
                
                html += '</div></div>';
            }
            
            html += '</div></div>';
            return html;
        },

        _renderFreeTab() {
            return `
                <div class="hentai-option-group">
                    <h4>自由输入</h4>
                    <p class="hentai-hint">直接输入你想做的事情，AI会根据你的描述生成内容</p>
                    <textarea id="hentaiFreeDesc" placeholder="描述你想要的情节...例如：用红酒和草莓在客厅的沙发上..."></textarea>
                </div>
            `;
        },

        _getDialogueIcon(type) {
            const icons = {
                '调情': '💕', '喘息': '😩', '撒娇': '🥺', '命令': '👑', '赞美': '😍'
            };
            return icons[type] || '💬';
        },

        // ==================== 用户交互处理 ====================

        currentSelections: {},

        switchTab(tab) {
            const content = document.getElementById('hentaiContent');
            if (!content) return;

            document.querySelectorAll('.hentai-tab').forEach(t => t.classList.remove('active'));
            event.target.classList.add('active');

            const renderMap = {
                'dialogue': () => this._renderDialogueTab(window.currentHentaiCharacters),
                'item': () => this._renderItemTab(),
                'action': () => this._renderActionTab(),
                'body': () => this._renderBodyTab(),
                'pose': () => this._renderPoseTab(),
                'location': () => this._renderLocationTab(),
                'style': () => this._renderStyleTab(),
                'keyword': () => this._renderKeywordTab(),
                'free': () => this._renderFreeTab()
            };

            content.innerHTML = renderMap[tab] ? renderMap[tab]() : '';
            this.currentSelections.tab = tab;
        },

        _renderKeywordTab() {
            const plays = this.playStyles || [];
            const categories = {};
            
            plays.forEach(p => {
                const cat = p.play.split(' ')[0] || '其他';
                if (!categories[cat]) categories[cat] = [];
                categories[cat].push(p);
            });

            let html = '<div class="hentai-option-group">';
            html += '<h4>选择玩法关键词（来自玩法库）</h4>';
            html += '<div class="hentai-keyword-search">';
            html += '<input type="text" id="keywordSearch" placeholder="搜索玩法..." oninput="HentaiSystemV2.searchKeywords(this.value)" />';
            html += '</div>';
            html += '<div class="hentai-keyword-categories" id="keywordCategories">';

            for (const [cat, items] of Object.entries(categories)) {
                html += `<div class="keyword-category"><h5>${cat}</h5>`;
                html += '<div class="keyword-list">';
                for (const item of items.slice(0, 10)) {
                    html += `<button class="keyword-btn" onclick="HentaiSystemV2.selectKeyword('${item.play}', '${item.desc}')" title="${item.desc}">${item.word}</button>`;
                }
                html += '</div></div>';
            }
            
            html += '</div></div>';
            return html;
        },

        searchKeywords(query) {
            if (!query) {
                document.getElementById('keywordCategories').style.display = 'block';
                return;
            }

            const plays = this.playStyles || [];
            const results = plays.filter(p => 
                p.word.includes(query) || 
                p.play.includes(query) || 
                p.desc.includes(query)
            ).slice(0, 20);

            const container = document.getElementById('keywordCategories');
            if (!container) return;

            let html = '<div class="search-results">';
            html += `<h5>搜索结果 (${results.length})</h5>`;
            html += '<div class="keyword-list">';
            for (const item of results) {
                html += `<button class="keyword-btn" onclick="HentaiSystemV2.selectKeyword('${item.play}', '${item.desc}')" title="${item.desc}">${item.word}</button>`;
            }
            html += '</div></div>';
            container.innerHTML = html;
        },

        selectKeyword(play, desc) {
            this.currentSelections.keyword = { play, desc };
            this.updateChoices();
        },

        _renderActionTab() {
            let html = '<div class="hentai-option-group">';
            html += '<h4>选择动作</h4>';
            html += '<div class="hentai-actions">';
            
            for (const [type, actions] of Object.entries(this.actions)) {
                html += `<div class="action-category"><h5>${type}</h5>`;
                html += '<div class="action-list">';
                
                for (const action of actions) {
                    html += `<button class="action-btn" onclick="HentaiSystemV2.selectAction('${action}')">${action}</button>`;
                }
                
                html += '</div></div>';
            }
            
            html += '</div></div>';
            return html;
        },

        selectDialogue(type) {
            this.currentSelections.dialogue = this.getRandomFromArray(this.dialogues[type]);
            this.updateChoices();
        },

        selectItemCategory(category) {
            const items = this.getRandomItems(category, 5);
            this.currentSelections.items = items;
            this.updateChoices();
        },

        selectBodyPart(part) {
            this.currentSelections.bodyPart = part;
            this.updateChoices();
        },

        selectPose(pose) {
            this.currentSelections.pose = pose;
            this.updateChoices();
        },

        selectLocation(location) {
            this.currentSelections.location = location;
            this.updateChoices();
        },

        selectStyle(style) {
            this.currentSelections.style = style;
            this.updateChoices();
        },

        selectAction(action) {
            this.currentSelections.action = action;
            this.updateChoices();
        },

        updateChoices() {
            const container = document.getElementById('hentaiChoices');
            if (!container) return;

            container.innerHTML = this._generateChoicesHTML();
        },

        _generateChoicesHTML() {
            const s = this.currentSelections;
            if (Object.keys(s).length === 0) {
                return '<p class="hentai-hint">请从上方选择选项，或直接输入描述</p>';
            }

            let html = '<div class="selected-items">';
            html += '<h4>已选择:</h4>';

            if (s.dialogue) html += `<span class="sel-tag">💬 ${s.dialogue}</span>`;
            if (s.items) html += `<span class="sel-tag">🎁 ${s.items.map(i => i.name).join(', ')}</span>`;
            if (s.bodyPart) html += `<span class="sel-tag">💅 ${s.bodyPart}</span>`;
            if (s.pose) html += `<span class="sel-tag">🧘 ${s.pose}</span>`;
            if (s.location) html += `<span class="sel-tag">📍 ${s.location}</span>`;
            if (s.style) html += `<span class="sel-tag">🎭 ${s.style}</span>`;
            if (s.action) html += `<span class="sel-tag">👋 ${s.action}</span>`;
            if (s.keyword) html += `<span class="sel-tag">🔑 ${s.keyword.play}</span>`;

            html += '</div>';
            html += '<button class="hentai-submit-btn" onclick="HentaiSystemV2.generateScene()">开始互动</button>';

            return html;
        },

        submitFree() {
            const input = document.getElementById('hentaiFreeDesc');
            if (input && input.value.trim()) {
                this.currentSelections.freeInput = input.value.trim();
                this.generateScene();
            }
        },

        // ==================== 生成场景 ====================

        async generateScene() {
            const worldId = localStorage.getItem('currentWorldId');
            const s = this.settings;
            const sel = this.currentSelections;

            if (!s.enabled) {
                alert('成人内容已禁用');
                return;
            }

            const participants = window.currentHentaiCharacters || [];
            if (participants.length === 0) {
                alert('请先选择参与互动的角色');
                return;
            }

            let prompt = this._buildPrompt(participants, sel, s.intensity);

            try {
                const response = await window.miniAI?.call?.(prompt, {
                    temperature: 0.9,
                    maxTokens: this._getWordCount(s.intensity)
                }) || '互动场景生成中...';

                this._onSceneGenerated(response, worldId);
                return response;
            } catch (e) {
                console.error('生成失败:', e);
                return '生成失败，请重试';
            }
        },

        _buildPrompt(participants, selections, intensity) {
            const pNames = participants.map(p => p.name).join('、');
            
            let prompt = `你是一个专业的情色小说作家。请根据以下设定创作一段引人入胜的亲密互动场景。\n\n`;
            prompt += `【参与者】${pNames}\n`;
            prompt += `【激烈程度】${intensity}%\n\n`;

            if (selections.freeInput) {
                prompt += `【用户自定义描述】${selections.freeInput}\n\n`;
            }

            if (selections.dialogue) {
                prompt += `【对话风格】:${selections.dialogue}\n`;
            }

            if (selections.items && selections.items.length > 0) {
                prompt += `【使用道具】:${selections.items.map(i => `${i.name}(${i.erotic})`).join(', ')}\n`;
            }

            if (selections.bodyPart) {
                prompt += `【接触部位】:${selections.bodyPart}\n`;
            }

            if (selections.pose) {
                prompt += `【性爱姿势】:${selections.pose}\n`;
            }

            if (selections.location) {
                prompt += `【场景地点】:${selections.location}\n`;
            }

            if (selections.style) {
                prompt += `【性爱风格】:${selections.style}\n`;
            }

            if (selections.action) {
                prompt += `【具体动作】:${selections.action}\n`;
            }

            if (selections.keyword) {
                prompt += `【指定玩法】:${selections.keyword.play}\n`;
                prompt += `【玩法描述】:${selections.keyword.desc}\n`;
            }

            const wordCount = this._getWordCount(intensity);
            
            prompt += `\n【写作要求】\n`;
            prompt += `1. 用细腻唯美的文字描写身体接触和情感交流\n`;
            prompt += `2. 通过对话、动作、心理描写营造暧昧氛围\n`;
            prompt += `3. ${this._getIntensityDescription(intensity)}\n`;
            prompt += `4. 适当运用比喻、暗示、联想等文学手法\n`;
            prompt += `5. 保持文学性和美感，避免粗俗直白\n`;
            prompt += `6. 字数要求: ${wordCount}\n`;
            prompt += `7. 结尾留有余韵，可以是继续发展或温馨收尾\n`;
            prompt += this._buildStylePrompt(intensity);

            return prompt;
        },

        _getWordCount(intensity) {
            if (intensity < 20) return 300;
            if (intensity < 40) return 500;
            if (intensity < 60) return 800;
            if (intensity < 80) return 1200;
            return 2000;
        },

        _getIntensityDescription(intensity) {
            const style = this.outputStyle;
            
            if (intensity < 20) {
                return `【日常描写】${style.identities.daily}。以调情、暧昧、轻抚为主，含蓄委婉，点到为止`;
            }
            if (intensity < 40) {
                return `【感官描写】${style.identities.erotic}。有亲密接触和爱抚，适度描写身体接触，但不过于露骨`;
            }
            if (intensity < 60) {
                return `【叙事描写】${style.identities.narrative}。激情描写为主，有详细的身体接触、感官体验和情感交流`;
            }
            if (intensity < 80) {
                return `【详细描写】${style.identities.creator}。深入详细的亲密描写，使用直接世俗的语言（${style.vocabulary.bodyParts.slice(0,5).join('、')}等），展现各种姿势和技巧`;
            }
            return `【极限描写】${style.identities.creator}。最详细最直接的描写，包括所有感官体验（视觉${style.senses.visual[0]}、听觉${style.senses.auditory[0]}、触觉${style.senses.tactile[0]}等），使用直接词汇`;
        },

        _buildStylePrompt(intensity) {
            const style = this.outputStyle;
            let prompt = '\n【写作风格指导】\n';
            
            prompt += `身份定位: ${style.identities.creator}\n`;
            
            if (intensity >= 60) {
                prompt += `- 使用直接词汇: ${style.vocabulary.bodyParts.slice(0, 8).join('、')}\n`;
                prompt += `- 体液描写: ${style.vocabulary.fluids.join('、')}\n`;
                prompt += `- 动作词汇: ${style.vocabulary.actions.slice(0, 6).join('、')}\n`;
            }
            
            if (intensity >= 40) {
                prompt += `- 感官描写:\n`;
                prompt += `  视觉: ${style.senses.visual.join('、')}\n`;
                prompt += `  听觉: ${style.senses.auditory.join('、')}\n`;
                prompt += `  触觉: ${style.senses.tactile.join('、')}\n`;
                if (intensity >= 70) {
                    prompt += `  嗅觉: ${style.senses.olfactory.join('、')}\n`;
                    prompt += `  味觉: ${style.senses.gustatory.join('、')}\n`;
                }
            }
            
            if (intensity >= 50) {
                prompt += `- 身体反应: ${style.bodyReactions.genitals.join('、')}、${style.bodyReactions.muscles.join('、')}\n`;
                prompt += `- 情感表达: ${style.emotions.join('、')}\n`;
            }
            
            if (intensity >= 70) {
                prompt += `- 动作创新: ${style.innovativeActions.insertion.join('、')}\n`;
                prompt += `- 对话风格: 直接放荡(${style.dialogue.explicit.slice(0,4).join('、')})、主导(${style.dialogue.dominant.slice(0,4).join('、')})\n`;
            }
            
            prompt += `- 节奏: ${style.rhythm.join(' → ')}\n`;
            prompt += `- 对比: ${style.contrasts.join('、')}\n`;
            
            return prompt;
        },

        _onSceneGenerated(content, worldId) {
            this.history.push({
                content: content.substring(0, 200),
                selections: {...this.currentSelections},
                timestamp: Date.now()
            });

            if (this.history.length > 100) {
                this.history = this.history.slice(-100);
            }

            this._saveHistory(worldId);

            if (window.HentaiSceneCallback) {
                window.HentaiSceneCallback(content);
            }
        },

        // ==================== 随机生成（用户点击随机按钮） ====================

        async generateRandom(worldId, characters) {
            this.init(worldId);
            const s = this.settings;

            if (!s.enabled) return null;

            const sel = {
                dialogue: this.getRandomFromArray(Object.values(this.dialogues).flat()),
                items: this.getRandomItems('foods', Math.ceil(s.intensity / 30)),
                bodyPart: this.getRandomFromArray(Object.values(this.bodyParts).flat()),
                pose: this.getRandomFromArray(Object.values(this.poses).flat()),
                location: this.getRandomFromArray(Object.values(this.locations).flat()),
                style: this.getRandomFromArray(Object.values(this.styles).flat()),
                action: this.getRandomFromArray(Object.values(this.actions).flat()),
                keyword: this.playStyles ? {
                    play: this.getRandomFromArray(this.playStyles)?.play || '',
                    desc: this.getRandomFromArray(this.playStyles)?.desc || ''
                } : null
            };

            this.currentSelections = sel;
            return await this.generateScene();
        },

        // ==================== 设置界面增强 ====================

        renderEnhancedSettingsPanel(worldId) {
            this.init(worldId);
            const s = this.settings;

            return `
                <div class="hentai-settings-v2">
                    <div class="setting-section">
                        <h4>
                            📊 基础设置
                            <button class="toggle-btn" onclick="var p=this.parentElement.parentElement;p.classList.toggle('collapsed');this.textContent=p.classList.contains('collapsed')?'展开':'收起'">收起</button>
                        </h4>
                        <div class="setting-content">
                            <div class="setting-row">
                                <label>启用成人内容</label>
                                <input type="checkbox" ${s.enabled ? 'checked' : ''} 
                                    onchange="HentaiSystemV2.toggleEnabled('${worldId}', this.checked)">
                            </div>
                            <div class="setting-row">
                                <label>激烈程度: ${s.intensity}%</label>
                                <input type="range" min="0" max="100" value="${s.intensity}"
                                    onchange="HentaiSystemV2.updateIntensity('${worldId}', this.value)">
                            </div>
                            <div class="setting-row">
                                <label>多样性: ${s.variety}%</label>
                                <input type="range" min="0" max="100" value="${s.variety}"
                                    onchange="HentaiSystemV2.updateVariety('${worldId}', this.value)">
                            </div>
                        </div>
                    </div>

                    <div class="setting-section">
                        <h4>
                            🎯 内容选项
                            <button class="toggle-btn" onclick="var p=this.parentElement.parentElement;p.classList.toggle('collapsed');this.textContent=p.classList.contains('collapsed')?'展开':'收起'">收起</button>
                        </h4>
                        <div class="setting-content">
                            ${this._renderSceneOption('dialogue', '💬 对话调情', worldId)}
                            ${this._renderSceneOption('道具', '🎁 道具互动', worldId)}
                            ${this._renderSceneOption('action', '👋 动作描写', worldId)}
                            ${this._renderSceneOption('body', '💅 身体接触', worldId)}
                            ${this._renderSceneOption('pose', '🧘 姿势体位', worldId)}
                            ${this._renderSceneOption('location', '📍 场景选择', worldId)}
                            ${this._renderSceneOption('style', '🎭 性爱风格', worldId)}
                        </div>
                    </div>

                    <div class="setting-section warning">
                        <h4>
                            ⚠️ 高级选项
                            <button class="toggle-btn" onclick="var p=this.parentElement.parentElement;p.classList.toggle('collapsed');this.textContent=p.classList.contains('collapsed')?'展开':'收起'">收起</button>
                        </h4>
                        <div class="setting-content">
                            ${this._renderSceneOption('extreme', '🔥 重口内容', worldId)}
                            ${this._renderSceneOption('weird', '💀 猎奇内容', worldId)}
                        </div>
                    </div>

                    <div class="setting-section">
                        <h4>
                            🧹 历史记录
                            <button class="toggle-btn" onclick="var p=this.parentElement.parentElement;p.classList.toggle('collapsed');this.textContent=p.classList.contains('collapsed')?'展开':'收起'">收起</button>
                        </h4>
                        <div class="setting-content">
                            <button class="btn btn-secondary" onclick="HentaiSystemV2.clearHistory('${worldId}')">
                                清空历史记录
                            </button>
                            <p class="setting-hint">已记录 ${this.usedCombinations.length} 个组合</p>
                        </div>
                    </div>
                </div>
            `;
        },

        _renderSceneOption(key, label, worldId) {
            const checked = this.settings?.scenes?.[key] ?? true;
            return `
                <div class="setting-row">
                    <label>${label}</label>
                    <input type="checkbox" ${checked ? 'checked' : ''}
                        onchange="HentaiSystemV2.toggleScene('${worldId}', '${key}', this.checked)">
                </div>
            `;
        },

        toggleEnabled(worldId, enabled) {
            this.settings.enabled = enabled;
            this._saveSettings(worldId);
        },

        updateIntensity(worldId, value) {
            this.settings.intensity = parseInt(value);
            this._saveSettings(worldId);
        },

        updateVariety(worldId, value) {
            this.settings.variety = parseInt(value);
            this._saveSettings(worldId);
        },

        toggleScene(worldId, key, value) {
            this.settings.scenes = this.settings.scenes || {};
            this.settings.scenes[key] = value;
            this._saveSettings(worldId);
        },

        _saveSettings(worldId) {
            DataManager.saveHentaiSettings(worldId, this.settings);
        },

        clearHistory(worldId) {
            if (confirm('确定清空所有历史记录吗？这会重置避免重复的系统。')) {
                this.history = [];
                this.usedCombinations = [];
                this._saveHistory(worldId);
                alert('历史记录已清空');
            }
        }
    };

    // =====================================================
    // 导出到全局
    // =====================================================

    window.DataManager = DataManager;
    window.TimeManager = TimeManager;
    window.WorldManager = WorldManager;
    window.InventoryManager = InventoryManager;
    window.TaskManager = TaskManager;
    window.CharacterPanelManager = CharacterPanelManager;
    window.HentaiSystem = HentaiSystem;
    window.HentaiSystemV2 = HentaiSystemV2;
    window.StoryEngine = StoryEngine;
    window.UIManager = UIManager;
    window.GoalManager = GoalManager;

})();
