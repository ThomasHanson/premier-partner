import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ChevronDown, LayoutTemplate, Settings } from 'lucide-react'
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Storage } from "@/lib/storage"

// const storage = new Storage()

const dropdownItems = [
    {
        button: 'Preferences',
        icon: <Settings />,
        title: 'Import Preferences',
        description: 'To import user preferences, import your JSON file below.',
    },
    {
        button: 'Buttons & Templates',
        icon: <LayoutTemplate />,
        title: 'Import Buttons & Templates',
        description: 'To import buttons & templates, import your JSON file below.',
    },
];

const formSchema = z.object({
    file: z.any().optional(),
});

const DynamicDialogItem = ({ button, icon, title, description }) => {

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
      });

      const onSubmit = async (data: z.infer<typeof formSchema>) => {
        if (data.file) {
          const reader = new FileReader();
          reader.onload = async (e) => {
            try {
              const json = JSON.parse(e.target.result as string);
              console.log(json); // This is where you handle the parsed JSON
              // Ensure the JSON matches your expected structure
              await saveUserPreferences(json); // Implement this function to save the preferences
            } catch (error) {
              console.error('Error parsing JSON:', error);
            }
          };
          reader.readAsText(data.file);
        }
      };

      const saveUserPreferences = async (preferences) => {
        try {
            // await storage.set("savedContact", JSON.stringify(preferences));
            console.log(JSON.stringify(preferences));
        } catch (error) {
          console.error('Error saving preferences:', error);
        }
      };

    return (
    <Dialog>
        <DialogTrigger>
            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
            <span className="mr-2 text-base">
                <span className="h-6 w-6"/>{icon}</span>
                    {button}
            </DropdownMenuItem>
        </DialogTrigger>
        
        <DialogContent>
            <DialogHeader>
                <DialogTitle>{title}</DialogTitle>
                <DialogDescription>{description}</DialogDescription>
            </DialogHeader>

            <div className="grid w-full max-w-sm items-center gap-1.5">
            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="w-full p-10">
                    <FormField
                        control={form.control}
                        name="file"
                        render={({ field }) => {
                            return (
                            <FormItem>
                                <FormLabel>File</FormLabel>
                                <FormControl>
                                    <Input
                                        accept=".json"
                                        type='file'
                                        onChange={(e) =>
                                            field.onChange(e.target.files ? e.target.files[0] : null)
                                        }
                                        {...field}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                            );
                        }}
                    />
                </form>
                </Form>
            </div>

            <DialogFooter>
                <Button type="submit">Import</Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
)};

const ImportPreferenceDropdown = () => {

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
    });

    const onSubmit = (data: z.infer<typeof formSchema>) => {
        console.log(data);
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button>
                    <span>Import Settings</span>
                    <ChevronDown className="ml-1 h-4 w-4" /> 
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
                {dropdownItems.map((item, index) => (
                <React.Fragment key={index}>
                    <DynamicDialogItem
                        button={item.button}
                        icon={item.icon}
                        title={item.title}
                        description={item.description}
                    />
                    {index < dropdownItems.length - 1 && <DropdownMenuSeparator />}
                </React.Fragment>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

export default ImportPreferenceDropdown