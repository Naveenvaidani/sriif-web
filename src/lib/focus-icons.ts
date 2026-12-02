import {
  Accessibility, Activity, Ambulance, Apple, Atom, Baby, Bandage, BarChart3, Beaker, Biohazard, Bluetooth, Bone, Bot, Brain, BrainCircuit,
  CircuitBoard, Cloud, Coins, Cpu, Database, Dna, Droplets, Dumbbell, Ear, Eye, Factory, Fingerprint, FlaskConical, Footprints, Glasses,
  Globe, GraduationCap, Hand, HeartHandshake, HeartPulse, Hospital, Laptop, Leaf, Lightbulb, Magnet, Microscope, Network, Orbit, Pill,
  Pipette, Printer, Puzzle, Radiation, Radio, Recycle, Rocket, Satellite, Scan, Server, ShieldCheck, Smartphone, Sparkles, Sprout,
  Stethoscope, Sun, Syringe, Telescope, TestTubes, Thermometer, TreePine, Trophy, Users, Watch, Waves, Wifi, Wind, Wrench, Zap,
  type LucideIcon,
} from "lucide-react";

/** Icons admins can pick for focus technologies and areas, grouped for easier picking. Names are what is saved. */
export const FOCUS_ICON_GROUPS: Record<string, Record<string, LucideIcon>> = {
  "Health & medicine": { Stethoscope, HeartPulse, Activity, Pill, Syringe, Hospital, Ambulance, Thermometer, Bandage, Bone, Ear, Eye, Baby, Hand, HeartHandshake },
  "Lab & life sciences": { Dna, Microscope, FlaskConical, Beaker, TestTubes, Pipette, Biohazard, Radiation, Atom, Magnet, Scan },
  "AI, data & devices": { Brain, BrainCircuit, Bot, Cpu, CircuitBoard, Database, Server, Cloud, Network, Smartphone, Laptop, Watch, Glasses, Printer, Wifi, Bluetooth, Radio, Satellite, Fingerprint, ShieldCheck, Sparkles },
  "Assistive & sports": { Accessibility, Dumbbell, Footprints, Trophy },
  "Climate & sustainability": { Leaf, Sprout, TreePine, Recycle, Sun, Wind, Droplets, Waves, Zap, Factory },
  "Food & nutrition": { Apple },
  "Business & other": { Lightbulb, Rocket, Puzzle, Users, Globe, GraduationCap, BarChart3, Coins, Wrench, Telescope, Orbit },
};

export const FOCUS_ICONS: Record<string, LucideIcon> = Object.assign({}, ...Object.values(FOCUS_ICON_GROUPS));
export const FOCUS_ICON_NAMES = Object.keys(FOCUS_ICONS);
