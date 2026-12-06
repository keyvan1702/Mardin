import React from "react";
import {
  Wrench, Settings, Headphones, Box, ShieldCheck, Award, PenTool, ThumbsUp, Users, Target,
} from "lucide-react";

const MAP = { wrench: Wrench, settings: Settings, headphones: Headphones, box: Box, shield: ShieldCheck, award: Award, pen: PenTool, thumbs: ThumbsUp, users: Users, target: Target };

// آیکن بر اساس کلید متنی داده‌های siteContent
export default function Icon({ name, size = 26, ...rest }) {
  const C = MAP[name] || ShieldCheck;
  return <C size={size} aria-hidden="true" {...rest} />;
}
