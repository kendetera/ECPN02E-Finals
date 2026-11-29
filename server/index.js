import { createApp } from './app.js';
import { createSupabaseStore } from './store/supabase.js';

const app = createApp({ store: createSupabaseStore() });
const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`SukiMart running on http://localhost:${port}`));
