/** SQL for the ids of the projects user $1 owns or belongs to. */
export const MY_PROJECT_IDS = `SELECT id::text FROM projects p WHERE p.created_by = $1 OR EXISTS (SELECT 1 FROM project_members m WHERE m.project_id = p.id AND m.user_id = $1)`;
