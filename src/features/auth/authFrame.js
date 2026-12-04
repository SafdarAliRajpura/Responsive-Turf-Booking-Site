import { createContext, useContext, useEffect } from 'react';

// Lets the login/register forms tell the shared <AuthLayout> what to show around them
// (accent colour, success spin, the live player card).
export const FrameContext = createContext(() => {});

export function useAuthFrame(partial, deps) {
    const report = useContext(FrameContext);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => { report(partial); }, deps);
}
