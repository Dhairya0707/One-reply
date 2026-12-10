ALTER TABLE usage_requests ADD COLUMN memory_exposure TEXT
    CHECK (memory_exposure IN ('applied', 'comparison'));
CREATE INDEX IF NOT EXISTS idx_usage_requests_output_reporting
    ON usage_requests(settled_at, output_feature) WHERE output_feature IS NOT NULL;
