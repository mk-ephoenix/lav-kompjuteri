// Wails rejects a binding's promise with the Go error's message as a plain
// string. Normalise it so callers always get an Error.
export async function call<T>(promise: Promise<T>): Promise<T> {
  try {
    return await promise
  } catch (err) {
    throw err instanceof Error ? err : new Error(String(err))
  }
}
