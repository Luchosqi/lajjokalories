// Read at request time so the same image can provision accounts offline
// and then run with all registration paths closed.
export function privateBeta() {
  return process.env.PRIVATE_BETA === "1";
}
