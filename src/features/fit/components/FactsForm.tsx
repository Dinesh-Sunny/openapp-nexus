"use client";

// "About you": the facts eligibility needs. Each field saves on its own.
import {
  Building2Icon,
  CakeIcon,
  MapPinIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { Input } from "@/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { type FitFacts, type FitRole, ROLE_LABEL } from "../lib/rules.ts";

export const FACT_FIELD_ID = {
  role: "fit-role",
  age: "fit-age",
  city: "fit-city",
  teamSize: "fit-team",
  hasCompany: "fit-company",
} as const;

function Row({
  icon,
  label,
  htmlFor,
  children,
}: {
  icon: ReactNode;
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 py-2.5">
      <span className="text-muted-foreground" aria-hidden>
        {icon}
      </span>
      <label
        htmlFor={htmlFor}
        className="w-24 shrink-0 text-sm text-muted-foreground"
      >
        {label}
      </label>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function FactsForm({
  facts,
  onChange,
}: {
  facts: FitFacts;
  onChange: (facts: FitFacts) => void;
}) {
  const set = (patch: Partial<FitFacts>) => onChange({ ...facts, ...patch });
  const text = (value: string) =>
    value.trim() === "" ? undefined : value.trim();
  return (
    <div className="flex flex-col divide-y divide-border">
      <Row
        icon={<UserIcon className="size-4" />}
        label="I am"
        htmlFor={FACT_FIELD_ID.role}
      >
        <NativeSelect
          id={FACT_FIELD_ID.role}
          className="w-full"
          value={facts.role ?? ""}
          onChange={(e) =>
            set({ role: (e.target.value || undefined) as FitRole | undefined })
          }
        >
          <NativeSelectOption value="">Not set</NativeSelectOption>
          {(Object.keys(ROLE_LABEL) as FitRole[]).map((role) => (
            <NativeSelectOption key={role} value={role}>
              {ROLE_LABEL[role]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Row>
      <Row
        icon={<CakeIcon className="size-4" />}
        label="Age"
        htmlFor={FACT_FIELD_ID.age}
      >
        <Input
          id={FACT_FIELD_ID.age}
          type="number"
          inputMode="numeric"
          min={13}
          max={120}
          placeholder="Not set"
          defaultValue={facts.age ?? ""}
          onBlur={(e) => {
            const n = Number(e.target.value);
            set({
              age:
                e.target.value && n >= 13 && n <= 120
                  ? Math.round(n)
                  : undefined,
            });
          }}
        />
      </Row>
      <Row
        icon={<MapPinIcon className="size-4" />}
        label="City"
        htmlFor={FACT_FIELD_ID.city}
      >
        <div className="flex gap-2">
          <Input
            id={FACT_FIELD_ID.city}
            placeholder="City"
            defaultValue={facts.city ?? ""}
            onBlur={(e) => set({ city: text(e.target.value) })}
          />
          <Input
            aria-label="Country"
            placeholder="Country"
            defaultValue={facts.country ?? ""}
            onBlur={(e) => set({ country: text(e.target.value) })}
          />
        </div>
      </Row>
      <Row
        icon={<UsersIcon className="size-4" />}
        label="Team"
        htmlFor={FACT_FIELD_ID.teamSize}
      >
        <NativeSelect
          id={FACT_FIELD_ID.teamSize}
          className="w-full"
          value={
            facts.teamSize === undefined
              ? ""
              : String(Math.min(facts.teamSize, 6))
          }
          onChange={(e) =>
            set({
              teamSize: e.target.value ? Number(e.target.value) : undefined,
            })
          }
        >
          <NativeSelectOption value="">Not set</NativeSelectOption>
          <NativeSelectOption value="1">Just me</NativeSelectOption>
          {[2, 3, 4, 5].map((n) => (
            <NativeSelectOption key={n} value={String(n)}>
              {n} people
            </NativeSelectOption>
          ))}
          <NativeSelectOption value="6">6 or more</NativeSelectOption>
        </NativeSelect>
      </Row>
      <Row
        icon={<Building2Icon className="size-4" />}
        label="Company"
        htmlFor={FACT_FIELD_ID.hasCompany}
      >
        <NativeSelect
          id={FACT_FIELD_ID.hasCompany}
          className="w-full"
          value={
            facts.hasCompany === undefined
              ? ""
              : facts.hasCompany
                ? "yes"
                : "no"
          }
          onChange={(e) =>
            set({
              hasCompany:
                e.target.value === "" ? undefined : e.target.value === "yes",
            })
          }
        >
          <NativeSelectOption value="">Not set</NativeSelectOption>
          <NativeSelectOption value="yes">
            I have a registered company
          </NativeSelectOption>
          <NativeSelectOption value="no">No company yet</NativeSelectOption>
        </NativeSelect>
      </Row>
    </div>
  );
}
