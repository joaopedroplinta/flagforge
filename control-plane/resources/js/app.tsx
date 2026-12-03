import '../css/app.css';
import { createInertiaApp } from '@inertiajs/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';

import { LocaleProvider } from '@/i18n/LocaleContext';

void createInertiaApp({
    serverHead: true,
    progress: {
        color: '#D9480F',
    },
    withApp: (app) => (
        <LocaleProvider>
            <LazyMotion features={domAnimation} strict>
                <MotionConfig reducedMotion="user">{app}</MotionConfig>
            </LazyMotion>
        </LocaleProvider>
    ),
});
