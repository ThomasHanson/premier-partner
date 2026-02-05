import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PackageIcon, TruckIcon } from 'lucide-react'
import React from 'react'
import TabContainer from '@/components/TabContainer'

// 1. Import Icons
import fedExLogo from '@/assets/tracking-icons/FedEx-Logo.png';
import purolatorLogo from '@/assets/tracking-icons/Purolator-Logo.png';
import upsLogo from '@/assets/tracking-icons/UPS-Logo.png';
import uspsLogo from '@/assets/tracking-icons/USPS-Logo.png'; // If you add it

// 2. Create Icon Mapping
const courierIcons: { [key: string]: string | undefined } = {
  'UPS': upsLogo,
  'FEDEX': fedExLogo,
  'PUROLATOR': purolatorLogo,
  'USPS': uspsLogo,
};

// 3. Helper Component for Icons (Updated with Tailwind CSS)
interface CourierIconProps {
  courierName: string;
  // className prop is removed as specific styling is now more direct
}

const CourierIcon: React.FC<CourierIconProps> = ({ courierName }) => {
  const normalizedCourierName = courierName.toUpperCase();
  const iconSrc = courierIcons[normalizedCourierName];

  if (iconSrc) {
    return (
      <img
        src={iconSrc}
        alt={`${courierName} logo`}
        // Tailwind classes for sizing and display:
        // max-h-[30px] sets max-height to 30px
        // max-w-[90px] sets max-width to 90px
        // inline-block and align-middle for proper alignment with text if any
        className="inline-block align-middle max-h-[30px] max-w-[90px]"
      />
    );
  }
  // Fallback: display the original courier name if no icon is found
  return <span title={courierName}>{courierName}</span>;
};


const TrackingTab = () => {
  const outgoingShipments = [
    {
      partNumber: '5B10W67260',
      description: 'Battery',
      quantity: 1,
      trackingNumber: '1Z9999W67260',
      courier: 'UPS',
      status: 'Shipped',
      deliveryDate: '2024-10-15',
      lastUpdated: '2024-10-10'
    },
    {
      partNumber: '02DL857',
      description: 'Display',
      quantity: 1,
      trackingNumber: '940011020083054857',
      courier: 'USPS', // Will fallback to text "USPS" as no icon is mapped yet
      status: 'In Transit',
      deliveryDate: '2024-10-16',
      lastUpdated: '2024-10-11'
    },
    {
      partNumber: '01AG234',
      description: 'System Board',
      quantity: 1,
      trackingNumber: '12345678901234567890',
      courier: 'FedEx',
      status: 'Delivered',
      deliveryDate: '2024-10-13',
      lastUpdated: '2024-10-12'
    },
  ];

  const incomingReturns = [
    {
      partNumber: '5B10W67261',
      description: 'Battery',
      quantity: 1,
      trackingNumber: '1Z9999W67261',
      courier: 'UPS',
      status: 'Received',
      deliveryDate: '2024-10-12',
      lastUpdated: '2024-10-12'
    },
    {
      partNumber: '02DL858',
      description: 'Display',
      quantity: 1,
      trackingNumber: '940011020083054858',
      courier: 'Purolator',
      status: 'In Transit',
      deliveryDate: '2024-10-18',
      lastUpdated: '2024-10-10'
    },
  ];

  return (
    <TabContainer>
      <Tabs defaultValue="outgoing">
        <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="outgoing">
          Outgoing
          <TruckIcon className="ml-2 h-4 w-4" />
        </TabsTrigger>
        <TabsTrigger value="incoming">
          Incoming
          <PackageIcon className="ml-2 h-4 w-4" />
        </TabsTrigger>
      </TabsList>

      {/* Outgoing Shipments */}
      <TabsContent value="outgoing">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Part #</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Qty</TableHead>
              <TableHead>Tracking #</TableHead>
              <TableHead>Courier</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Delivery</TableHead>
              <TableHead>Updated</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {outgoingShipments.map((shipment, index) => (
              <TableRow key={`out-${index}`}>
                <TableCell className="font-medium">{shipment.partNumber}</TableCell>
                <TableCell>{shipment.description}</TableCell>
                <TableCell className="text-center">{shipment.quantity}</TableCell>
                <TableCell>
                  <a
                    href={`#track-${shipment.trackingNumber}`} // Replace with actual tracking link logic
                    title={`Track ${shipment.trackingNumber}`}
                    className="text-blue-600 hover:underline"
                    onClick={(e) => { e.preventDefault(); console.log(`Track: ${shipment.trackingNumber} with ${shipment.courier}`)}}
                  >
                    {shipment.trackingNumber}
                  </a>
                </TableCell>
                <TableCell>
                  <CourierIcon courierName={shipment.courier} />
                </TableCell>
                <TableCell>{shipment.status}</TableCell>
                <TableCell>{shipment.deliveryDate}</TableCell>
                <TableCell>{shipment.lastUpdated}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TabsContent>

      {/* Incoming Returns */}
      <TabsContent value="incoming">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Part #</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Qty</TableHead>
              <TableHead>Tracking #</TableHead>
              <TableHead>Courier</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Delivery</TableHead>
              <TableHead>Updated</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {incomingReturns.map((returnItem, index) => (
              <TableRow key={`in-${index}`}>
                <TableCell className="font-medium">{returnItem.partNumber}</TableCell>
                <TableCell>{returnItem.description}</TableCell>
                <TableCell className="text-center">{returnItem.quantity}</TableCell>
                <TableCell>
                  <a
                    href={`#track-${returnItem.trackingNumber}`} // Replace with actual tracking link logic
                    title={`Track ${returnItem.trackingNumber}`}
                    className="text-blue-600 hover:underline"
                    onClick={(e) => { e.preventDefault(); console.log(`Track: ${returnItem.trackingNumber} with ${returnItem.courier}`)}}
                  >
                    {returnItem.trackingNumber}
                  </a>
                </TableCell>
                <TableCell>
                  <CourierIcon courierName={returnItem.courier} />
                </TableCell>
                <TableCell>{returnItem.status}</TableCell>
                <TableCell>{returnItem.deliveryDate}</TableCell>
                <TableCell>{returnItem.lastUpdated}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TabsContent>
      </Tabs>
    </TabContainer>
  );
}

export default TrackingTab;
