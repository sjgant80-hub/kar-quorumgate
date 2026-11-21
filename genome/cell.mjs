// cell.mjs — QuorumGate's three answers for the birth check (seed.json, genome/).
//
// judge  QuorumGate's own tally (kernel.mjs, tallyQuorum). A claimed outcome for a ballot (was the quorum met, and
//        which choice won) is verified when the kernel, counting each distinct voter once at a valid weight, reaches
//        the same outcome; unverified when it does not. The birth check's bad case is the double-vote attack from the
//        page: three rows, two of them the same person, claimed as a met quorum of three. The kernel counts two.
//        Refused when the input is not a ballot the kernel can count, or the claim is not a met flag and a winner.
// lane   a ballot the kernel can count: a list of votes and a non-negative, finite threshold (the kernel says ok).
//        A request to carry out what a vote approved is out of lane and goes to Kar: QuorumGate counts, people act.
import { tallyQuorum } from '../kernel.mjs';

const isObj = (v) => v !== null && typeof v === 'object';
const isWinner = (w) => typeof w === 'string' || w === null;

export async function judge(input) {
  if (!(await inLane(input)) || typeof input.met !== 'boolean' || !isWinner(input.winner)) return 'refused';
  const r = tallyQuorum(input.entries, input.threshold);
  return r.met === input.met && r.winner === input.winner ? 'verified' : 'unverified';
}

export async function inLane(input) {
  return isObj(input) && tallyQuorum(input.entries, input.threshold).ok === true;
}

// health: QuorumGate cannot see its page's visitors or its callers from inside the repository, so it says so
export async function health() {
  return { used: null, dependedOn: null, lastEarned: null };
}
