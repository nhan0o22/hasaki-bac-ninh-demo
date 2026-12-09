import { evaluate } from '../shared/recommend';
import { cutoff, makeSeedActivities, seedProducts, seedProfiles } from '../shared/seed';

console.log(JSON.stringify(evaluate(seedProducts, seedProfiles, makeSeedActivities(), cutoff), null, 2));
