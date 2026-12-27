import { expect, test } from '@playwright/test';
import { dashboardUids, loadDashboard, panelsOf, queryPanel } from '../support/e2e/grafana';

const DAY = 86_400;
const RANGES = [
  { range: 'an hour', options: () => ({}) },
  { range: '90 days', options: () => ({ fromMs: Date.now() - 90 * DAY * 1000, intervalSecs: DAY }) },
];

/**
 * Every query on every dashboard must run. Whether it has data depends on traffic,
 * so that is checked per dashboard, after its own spec has driven it.
 */
test.describe('grafana panels', () => {
  for (const uid of dashboardUids()) {
    for (const { range, options } of RANGES) {
      test(`${uid}: every query runs over ${range}`, async () => {
        const dashboard = await loadDashboard(uid);
        const failures: string[] = [];

        for (const panel of panelsOf(dashboard)) {
          for (const result of await queryPanel(dashboard, panel, options())) {
            if (result.error) failures.push(`${panel.title} ${result.refId}: ${result.error}`);
          }
        }

        expect(failures).toEqual([]);
      });
    }
  }
});
