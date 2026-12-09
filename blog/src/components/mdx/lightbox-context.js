import { createContext, useContext } from "react";

export const LightboxContext = createContext(() => {});
export const useLightbox = () => useContext(LightboxContext);
