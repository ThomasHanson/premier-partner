import React, { type ReactElement } from 'react'
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"

interface LayoutProps extends React.PropsWithChildren {
    name: string,
    children: ReactElement
}

const OptionsLayout = (props: LayoutProps) => {
  return (
    <Card>
        <CardHeader>
            <CardTitle className='font-bold'>{props.name}</CardTitle>
        </CardHeader>

        <CardContent>
            {props.children}
        </CardContent>
    </Card>
  );
};

export default OptionsLayout;
