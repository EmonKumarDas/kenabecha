import React from "react";
import {
  Laptop,
  MonitorSpeaker,
  Cpu,
  Monitor,
  Smartphone,
  Tablet,
  Gamepad2,
  Watch,
  Headphones,
  Wifi,
  Printer,
  Tv,
  BatteryCharging,
  Camera,
  Shield,
  Server,
  Code2,
  Sparkles,
  Layers,
} from "lucide-react";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Laptop,
  MonitorSpeaker,
  Cpu,
  Monitor,
  Smartphone,
  Tablet,
  Gamepad2,
  Watch,
  Headphones,
  Wifi,
  Printer,
  Tv,
  BatteryCharging,
  Camera,
  Shield,
  Server,
  Code2,
  Sparkles,
};

export default function CategoryIcon({
  name,
  slug,
  className = "w-5 h-5",
}: {
  name?: string | null;
  slug?: string | null;
  className?: string;
}) {
  if (name && ICON_MAP[name]) {
    const IconComp = ICON_MAP[name];
    return <IconComp className={className} />;
  }

  const s = (slug || "").toLowerCase();
  if (s.includes("laptop")) return <Laptop className={className} />;
  if (s.includes("desktop")) return <MonitorSpeaker className={className} />;
  if (s.includes("component")) return <Cpu className={className} />;
  if (s.includes("monitor")) return <Monitor className={className} />;
  if (s.includes("phone")) return <Smartphone className={className} />;
  if (s.includes("tablet")) return <Tablet className={className} />;
  if (s.includes("gaming")) return <Gamepad2 className={className} />;
  if (s.includes("gadget")) return <Watch className={className} />;
  if (s.includes("accessor")) return <Headphones className={className} />;
  if (s.includes("network") && !s.includes("server")) return <Wifi className={className} />;
  if (s.includes("office")) return <Printer className={className} />;
  if (s.includes("appliance")) return <Tv className={className} />;
  if (s.includes("power")) return <BatteryCharging className={className} />;
  if (s.includes("security")) return <Shield className={className} />;
  if (s.includes("camera")) return <Camera className={className} />;
  if (s.includes("server")) return <Server className={className} />;
  if (s.includes("software")) return <Code2 className={className} />;
  if (s.includes("lifestyle")) return <Sparkles className={className} />;

  return <Layers className={className} />;
}
