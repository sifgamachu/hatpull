// Destinations are separate from the actions that create an exchange or list.
// A navigation link must never change an existing celebration's mode.
export const ACCOUNT_DESTINATIONS = [
  { id: 'celebrations', label: 'Celebrations', href: '/my' },
  { id: 'wishes', label: 'Wish lists', href: '/wish-lists' },
  { id: 'gifts', label: 'Gift Finder', href: '/gift-finder' },
];

export function celebrationCurrent({selected,id,href,pathname}){
  if(selected!==id)return undefined;
  if(id==='people'||id==='messages')return href.split('#')[0]===pathname?'location':'true';
  return href===pathname?'page':'true';
}

export function celebrationSection({ pathname, hash = '', gid, page = 'overview' }) {
  if (pathname !== `/g/${gid}`) return page;
  if (hash === '#celebration-people') return 'people';
  if (hash === '#celebration-messages') return 'messages';
  return 'overview';
}

export function celebrationDestinations({ gid, mid, admin = false }) {
  return [
    { id: 'overview', label: 'Overview', href: `/g/${gid}` },
    ...(mid ? [{ id: 'wishes', label: 'My wish list', href: `/g/${gid}/w/${mid}` }] : []),
    { id: 'people', label: 'Everyone’s wishes', href: `/g/${gid}#celebration-people` },
    { id: 'messages', label: 'Messages', href: `/g/${gid}#celebration-messages` },
    ...(admin ? [{ id: 'invite', label: 'Invite people', href: `/invite/${gid}` }] : []),
  ];
}
