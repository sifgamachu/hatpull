import GiftFinderWorkspace from "./GiftFinderWorkspace";
import Festive from "./Festive";
import {JourneyPaths} from './JourneyUI';
export default function GiftFinder(){return <div className="journey-surface reference-gift-finder"><Festive/><JourneyPaths active="gifts"/><GiftFinderWorkspace compact/></div>;}
