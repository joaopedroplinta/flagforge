use laravel::broadcast::Channels;

pub fn routes(_channel: &mut Channels) {
    // Deny-by-default: no unauthenticated starter broadcast channels are registered.
}
