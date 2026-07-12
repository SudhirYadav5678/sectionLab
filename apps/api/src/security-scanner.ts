export async function scanBufferForMalware(buffer: Buffer) {
  const ascii = buffer.toString("ascii");
  if (ascii.includes("EICAR-STANDARD-ANTIVIRUS-TEST-FILE")) {
    return { ok: false, reason: "Malware signature detected." };
  }
  return { ok: true as const };
}
