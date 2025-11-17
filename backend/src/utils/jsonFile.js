import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PENDING_TEAMS_FILE = path.join(__dirname, '../../data/pending_teams.json');

// Đảm bảo thư mục data tồn tại
const dataDir = path.dirname(PENDING_TEAMS_FILE);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Đảm bảo file tồn tại
if (!fs.existsSync(PENDING_TEAMS_FILE)) {
  fs.writeFileSync(PENDING_TEAMS_FILE, JSON.stringify([], null, 2));
}

export function readPendingTeams() {
  try {
    const data = fs.readFileSync(PENDING_TEAMS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Lỗi đọc file pending_teams.json:', error);
    return [];
  }
}

export function writePendingTeams(teams) {
  try {
    fs.writeFileSync(PENDING_TEAMS_FILE, JSON.stringify(teams, null, 2));
    return true;
  } catch (error) {
    console.error('Lỗi ghi file pending_teams.json:', error);
    return false;
  }
}

export function addPendingTeam(teamData) {
  const teams = readPendingTeams();
  teams.push(teamData);
  return writePendingTeams(teams);
}

export function updatePendingTeam(id, updates) {
  const teams = readPendingTeams();
  const index = teams.findIndex(t => t.id === id);
  if (index !== -1) {
    teams[index] = { ...teams[index], ...updates, updatedAt: new Date().toISOString() };
    return writePendingTeams(teams);
  }
  return false;
}

export function removePendingTeam(id) {
  const teams = readPendingTeams();
  const filtered = teams.filter(t => t.id !== id);
  return writePendingTeams(filtered);
}
