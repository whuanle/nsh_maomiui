import { context } from "nsh";

/** Native base controls can dispatch outside the reactive owner of the listener. */
export const ErrorHandlerContext = context<(error: unknown) => void>(error => { throw error; });

export function useErrorHandler() {
  return ErrorHandlerContext();
}
