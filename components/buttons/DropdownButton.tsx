import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ChevronDownIcon, UploadIcon, DownloadIcon } from "@radix-ui/react-icons"
import React, { type ReactNode } from 'react';

interface Props {
  buttonName: string;
  icon?: ReactNode;
  children?: ReactNode;
}

const DropdownButton = ({ buttonName, icon, children }) => {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary">
          {icon && <span className="mr-2 h-4 w-4">{icon}</span>} {buttonName} <ChevronDownIcon className="rounded ml-2"/>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default DropdownButton;
