// Scope only in-flight requests and consent to the current authenticated identity.
// Existing guest-link storage and account restoration remain owned by their modules.
export function createSessionScope(onChange = () => {}) {
  let ready = false, identity = null, generation = 0;
  return {
    update(next, signedOut = false) {
      if (ready && (identity !== next || signedOut)) {
        generation++;
        onChange();
      }
      identity = next;
      ready = true;
    },
    capture() {
      const started = generation, initialized = ready;
      return {
        ready: initialized,
        key: `${generation}:${identity || 'guest'}`,
        assertCurrent() {
          if (started !== generation) throw Error('account_changed');
        },
      };
    },
  };
}
