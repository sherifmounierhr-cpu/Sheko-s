-- 033: lets the apply gate's database login switch to the restricted hr_apply_gate role (set role).
-- Run after 030. Already run on the live project (Dec 22, 2026). Safe to re-run.
grant hr_apply_gate to neondb_owner;
