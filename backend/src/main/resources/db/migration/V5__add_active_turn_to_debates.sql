ALTER TABLE debates
    ADD COLUMN turn_number integer,
    ADD COLUMN intervention_number integer,
    ADD COLUMN intervention_started_at timestamptz,
    ADD CONSTRAINT chk_debate_active_turn CHECK (
        (turn_number IS NULL AND intervention_number IS NULL AND intervention_started_at IS NULL)
        OR
        (turn_number IS NOT NULL AND intervention_number IS NOT NULL AND intervention_started_at IS NOT NULL
            AND turn_number BETWEEN 1 AND number_of_turns
            AND intervention_number >= 1)
    );
