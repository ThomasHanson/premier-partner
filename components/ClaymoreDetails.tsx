import React, { type ReactElement } from 'react';
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import DeleteClaymoreButton from './buttons/DeleteClaymoreButton';
import PayloadData from '@content';
import { ScanEyeIcon } from 'lucide-react';

export interface ClaymoreProps extends React.PropsWithChildren {
    header: string;
    payloadData: typeof PayloadData;
    savedDetails?: boolean;
    children: ReactElement;
    badges?: string[]; // Accept badges as a prop
}

const ContactInfo = ({ contact }) => (
    <div className="flex items-center space-x-4 rounded-md border p-4">
        {contact.name}
        <br />
        {contact.phoneNum}
        <br />
        {contact.email}
    </div>
);

const CaseInfo = ({ caseData, workOrder }) => (
    <>
        <div className="flex items-center space-x-4 rounded-md border p-4">
            {caseData.serialNumber} - Type {caseData.machineType}
            <br />
            {caseData.productName}
        </div>
        <div className="flex items-center space-x-4 rounded-md border p-4">
            Case # {caseData.caseNumber}
            <br />
            WO # {workOrder?.workOrderNumber}
        </div>
    </>
);

const ClaymoreDetails = ({ header, payloadData, savedDetails, children, badges }: ClaymoreProps) => {
    const { contact, case: caseData, workOrder } = payloadData || {};

    return (
        <Card>
            <CardHeader>
                <CardTitle className='font-bold'>
                    {header}
                    {badges?.map((badge, index) => (
                        <Badge className="ml-1.5 bg-green-500 text-white hover:bg-green-600">
                            <ScanEyeIcon className="h-4 w-4" />
                        </Badge>
                    ))}
                    {savedDetails && <Badge className="ml-1.5 bg-red-500 text-white hover:bg-red-600">OLD</Badge>}
                </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
                {contact && <ContactInfo contact={contact} />}
                {caseData && <CaseInfo caseData={caseData} workOrder={workOrder} />}
            </CardContent>
            <CardFooter className='flex space-x-4'>
                {children}
                {savedDetails && <DeleteClaymoreButton />}
            </CardFooter>
        </Card>
    );
};

export default ClaymoreDetails;
