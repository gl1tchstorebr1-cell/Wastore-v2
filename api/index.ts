import { createApiApp } from '../server/app.ts';
import { getServerEnv } from '../server/config/env.ts';

const env = getServerEnv();
const { app } = createApiApp({ env });

export default app;
