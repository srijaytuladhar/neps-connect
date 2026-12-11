"use client";

import { useState } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { Field, Select } from "@/components/forms/fields";
import { Input } from "@/components/ui/input";

interface Province {
  id: string;
  nameEn: string;
  districts: { id: string; nameEn: string }[];
}

interface Props {
  provinces: Province[];
  defaultDistrictId: string;
  district: UseFormRegisterReturn;
  municipality: UseFormRegisterReturn;
  labels: { province: string; district: string; municipality: string; choose: string };
  errors: { districtId?: string; municipality?: string };
}

/** Province narrows the district list; only the district is stored. */
export function LocationFields(props: Props) {
  const { provinces, defaultDistrictId, district, municipality, labels, errors } = props;
  const [provinceId, setProvinceId] = useState(
    () => provinces.find((p) => p.districts.some((d) => d.id === defaultDistrictId))?.id ?? "",
  );
  const districts = provinces.find((p) => p.id === provinceId)?.districts ?? [];

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Field id="provinceId" label={labels.province}>
        <Select
          id="provinceId"
          value={provinceId}
          onChange={(event) => {
            setProvinceId(event.target.value);
            // A district from the old province must not stay selected.
            void district.onChange({ target: { name: district.name, value: "" } });
          }}
        >
          <option value="">{labels.choose}</option>
          {provinces.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nameEn}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="districtId" label={labels.district} error={errors.districtId}>
        {/* Remounts with the province, so its options and value stay in step. */}
        <Select id="districtId" key={provinceId} disabled={!provinceId} {...district}>
          <option value="">{labels.choose}</option>
          {districts.map((d) => (
            <option key={d.id} value={d.id}>
              {d.nameEn}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="municipality" label={labels.municipality} error={errors.municipality}>
        <Input id="municipality" {...municipality} />
      </Field>
    </div>
  );
}
