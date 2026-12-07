import './styles/main.css';
import { getSpaceBySlug } from './lib/supabase';
import { renderGate } from './components/gate';
import { renderHub } from './components/hub';
import { renderStudio } from './components/studio';

async function bootstrap() {
    const app = document.getElementById('app') as HTMLElement;
    const path = window.location.pathname.replace(/\/+$/, '');

    // Match partner route: /c/:slug
    if (path.startsWith('/c/')) {
        const slug = decodeURIComponent(path.slice(3));
        app.innerHTML = `<div class="container"><div id="gate-view"><p style="color:#9d174d; font-weight:bold;">Loading your space... 💖</p></div></div>`;

        const space = await getSpaceBySlug(slug);
        if (!space) {
            app.innerHTML = `
                <div class="container">
                    <div id="gate-view">
                        <h1 style="font-size:1.8em;">Space Not Found 💔</h1>
                        <p class="step-subtext">We couldn't find a For You Page at <strong>/c/${slug}</strong>.</p>
                        <a href="/" class="btn btn-yes" style="text-decoration:none; display:inline-block;">Create Your Own ✨</a>
                    </div>
                </div>
            `;
            return;
        }

        const openHub = () => renderHub(app, space, openGate, false);
        const openGate = () => renderGate(app, space, openHub);

        if (localStorage.getItem(`fyp_unlocked_${space.slug}`) === 'true') {
            openHub();
        } else {
            openGate();
        }
        return;
    }

    // Default route (/): Creator Studio
    await renderStudio(app);
}

bootstrap();