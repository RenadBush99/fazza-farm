"use client";
import dynamic from "next/dynamic";

const Portrait = dynamic(() => import("@/garden/scene/Portrait"), { ssr: false });
export const Studio = () => <Portrait />;
