import type { SVGProps } from "react";

const Icon = ({ children, ...p }: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    {children}
  </svg>
);

export const Close = () => <Icon><path d="M6 6.2c4 3.6 8 7.6 12 11.8M18 6.2C14 9.8 10 13.8 6 18" /></Icon>;
/** Points along the reading direction: left is forward in Arabic. */
export const Forward = () => <Icon><path d="M20 12H5m6-6.5C9.5 8 7.5 10.3 5 12c2.5 1.7 4.5 4 6 6.5" /></Icon>;
export const Back = () => <Icon><path d="M4 12h15m-6-6.5c1.5 2.5 3.5 4.8 6 6.5-2.5 1.7-4.5 4-6 6.5" /></Icon>;
export const Share = () => <Icon><path d="M12 15V4m-4 3.5C9.7 6.7 11 5.5 12 4c1 1.5 2.3 2.7 4 3.5M6 12c-1 2.5-1.2 5-1 8h14c.2-3 0-5.5-1-8" /></Icon>;
export const Register = () => <Icon><path d="M12 6.5C9.5 4.8 6.5 4.3 3.5 4.5v13.5c3-.2 6 .3 8.5 2 2.5-1.7 5.5-2.2 8.5-2V4.5c-3-.2-6 .3-8.5 2Zm0 0V20" /></Icon>;
export const Sprout = () => <Icon><path d="M12 21c0-4 .2-7 0-9m0 0C11.5 7.5 8 5 3.5 5.5 4 10 7.5 12.5 12 12Zm0 2c.3-4 3.5-6.5 8.5-6-.3 4-3.5 6.5-8.5 6Z" /></Icon>;
export const Check = () => <Icon><path d="M5 12.5c2 1.5 3.5 3.3 4.7 5.3C12 13 15 9 19.5 6" /></Icon>;
export const Home = () => <Icon><path d="M4 11c3-2 5.7-4.3 8-7 2.3 2.7 5 5 8 7M6 10v10h12V10M10 20v-5.5a2 2 0 0 1 4 0V20" /></Icon>;
export const Person = () => <Icon><circle cx="12" cy="8" r="3.6" /><path d="M5 20c.6-4 3.2-6 7-6s6.4 2 7 6" /></Icon>;
export const Pen = () => <Icon><path d="M4.5 19.5c.4-2 .9-3.7 1.7-5.3L16 4.5 19.5 8 9.8 17.8c-1.6.8-3.3 1.3-5.3 1.7Z" /></Icon>;
export const WhatsApp = () => <Icon><path d="M4 20l1.2-4A8.3 8.3 0 1 1 8.3 19L4 20Z" /><path d="M9 8.5c-.3 3 2.8 6.3 6 6.5l.9-1.6-2-1.2-1 .9c-1-.5-1.8-1.3-2.3-2.3l.9-1-1.1-2L9 8.5Z" /></Icon>;
