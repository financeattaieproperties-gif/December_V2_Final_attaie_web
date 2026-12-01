ALTER TABLE core_management_tasks
 ADD COLUMN progress TINYINT UNSIGNED NULL,
 ADD COLUMN original_deadline_at DATETIME NULL,
 ADD COLUMN delay_reason TEXT NULL,
 ADD COLUMN proposed_deadline_at DATETIME NULL;

UPDATE core_management_tasks
 SET original_deadline_at=deadline_at,
     progress=CASE status WHEN 'todo' THEN 0 WHEN 'completed' THEN 100 ELSE NULL END;
