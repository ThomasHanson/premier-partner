import React from 'react'
 
import { Input } from "@/components/ui/input"
import {
  FormControl,
  FormDescription,
  FormItem,
  FormLabel,
} from "@/components/ui/form"
import { Switch } from "@/components/ui/switch"

interface FormFieldProps {
    control: any;
    name: string;
    label: string;
    description: string;
    type: 'switch' | 'input';
}

const PreferenceField: React.FC<FormFieldProps> = ({ control, name, label, description, type }) => {
    return (
        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
            <div className="space-y-0.5">
                <FormLabel>{label}</FormLabel>
                <FormDescription>{description}</FormDescription>
            </div>
            <FormControl>
                {type === 'switch' ? (
                    <Switch
                        checked={control.fields[name].value}
                        onCheckedChange={(value) => control.fields[name].onChange(value)}
                    />
                ) : type === 'input' ? (
                    <Input
                        value={control.fields[name].value}
                        onChange={(e) => control.fields[name].onChange(e.target.value)}
                    />
                ) : null}
            </FormControl>
        </FormItem>
    );
};

export default PreferenceField