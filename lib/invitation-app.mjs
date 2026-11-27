// Only the public group invitation crosses from the website into the app.
// Never forward the current URL, participant tokens or organizer credentials.
export function invitationAppLinks(code) {
  if (typeof code !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(code)) return null;
  return {
    web: `https://hatpull.com/join/${code}`,
    native: `hatpull://join/${code}`,
  };
}
