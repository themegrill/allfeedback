import { Input } from '@/components/ui/input';
import { type ComponentProps, useEffect, useState } from 'react';

type Props = Omit<
	ComponentProps<typeof Input>,
	'type' | 'value' | 'onChange' | 'onBlur' | 'min' | 'max'
> & {
	value: number;
	onChange: (value: number) => void;
	min?: number;
	max?: number;
};

const clamp = (value: number, min?: number, max?: number) => {
	let v = value;
	if (min !== undefined) v = Math.max(min, v);
	if (max !== undefined) v = Math.min(max, v);
	return v;
};

/**
 * Number box that can be emptied while typing; the value is clamped to
 * min/max only when the field loses focus.
 */
export const NumberInput = ({ value, onChange, min, max, ...props }: Props) => {
	const [draft, setDraft] = useState(String(value));

	useEffect(() => setDraft(String(value)), [value]);

	return (
		<Input
			{...props}
			type="number"
			min={min}
			max={max}
			value={draft}
			onChange={(e) => {
				const raw = e.target.value;
				setDraft(raw);
				const n = Number(raw);
				if (raw !== '' && Number.isFinite(n) && n === clamp(n, min, max)) {
					onChange(n);
				}
			}}
			onBlur={() => {
				const n = Number(draft);
				const v = clamp(
					draft === '' || !Number.isFinite(n) ? (min ?? 0) : n,
					min,
					max,
				);
				setDraft(String(v));
				if (v !== value) onChange(v);
			}}
		/>
	);
};
