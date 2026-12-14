import {safetyError} from "./safety/consent.mjs";
import { cleanWishDemographics } from './gift-preferences.mjs';
// Private wish-list data is never put in the public catalog cache.
function ownedMember(state, target) {
  const member = state?.members?.find(m => m.id === target?.mid);
  if (!state?.me || !member || !(member.id === state.me.id || (member.kid && member.parent_id === state.me.id))) throw new Error('forbidden');
  return member;
}
export function ownedGiftDemographics(state, target) {
  return cleanWishDemographics(ownedMember(state,target).profile);
}
export function ownedGiftItems(state, target) {
  const member = ownedMember(state,target);
  return Array.isArray(member.profile?.items) ? member.profile.items : [];
}
export function mergeSavedWish(items, wish) {
  if (!Array.isArray(items)) return items;
  return items.some(w => w.id === wish.id) ? items.map(w => w.id === wish.id ? wish : w) : [...items, wish];
}
export function giftListError(error) {
  const safety=safetyError(error,'unknown'); if(safety!=='unknown')return safety;
  return /forbidden|^not_found$/.test(error?.message) ? 'Open your invitation or sign in again to access this gift list.' : /wish_not_found/.test(error?.message) ? 'This gift was removed on another device. Refresh your list to see the latest gifts.' : /wish_list_full|too large/.test(error?.message) ? 'Your gift list is full. Remove a gift or shorten a few notes first.' : 'We couldn’t update your list. Your saved gifts are safe. Try again.';
}
