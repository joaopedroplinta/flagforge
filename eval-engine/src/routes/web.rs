use laravel::prelude::*;

pub fn routes(route: &mut Router) {
    // Headless evaluation engine exposes no browser web pages.
    route.fallback(async || laravel::abort(404));
}
