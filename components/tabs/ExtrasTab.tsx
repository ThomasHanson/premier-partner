import TabContainer from '@/components/TabContainer'
import React, { useMemo } from 'react';
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import pfpThomas from "@/assets/credits/pfp-thomas.png";
import pfpMax from "@/assets/credits/pfp-max.png";
import pfpRyan from "@/assets/credits/pfp-ryan.png";
import pfpRyanMckillip from "@/assets/credits/pfp-ryan-mckillip.png";
import supportQr from "@/assets/support/bmc_qr.png";
import supportButton from "@/assets/support/bmc_button.png";
import { Button } from '@/components/ui/button';
import { useVariables } from '@/hooks/useVariables';
import { ExternalLink, Users, Coffee, Link as LinkIcon, FlaskConical } from 'lucide-react';

const ExtrasTab = () => {
  const { allVariables } = useVariables();
  const selectorVariables = useMemo(() => {
    return allVariables.filter(v => v.type === 'selector');
  }, [allVariables]);

  const users = [
    {
      name: 'Thomas Hanson',
      role: 'Project Lead / Creator',
      version: 'Current Version',
      imageUrl: pfpThomas,
      isCurrent: true
    },
    {
      name: 'Ryan Mckillip',
      role: 'Guinea Pig',
      version: 'Current Version',
      imageUrl: pfpRyanMckillip,
      isCurrent: true
    },
    {
      name: 'Max Pappadia',
      role: 'Project Lead / Creator',
      version: 'Original Version',
      imageUrl: pfpMax,
      isCurrent: false
    },
    {
      name: 'Ryan Williams',
      role: 'e-Ticket Reference',
      version: 'Original Version',
      imageUrl: pfpRyan,
      isCurrent: false
    },
  ];

  const handleTestSelector = (selector: string) => {
    console.log("Testing selector:", selector);
  };

  const quickLinks = [
    {
      category: "Lenovo Support",
      links: [
        { label: "PC Support Center", url: "https://pcsupport.lenovo.com" },
        { label: "Lenovo Vantage Support", url: "https://support.lenovo.com/us/en/solutions/ht503786" },
        { label: "Warranty Lookup", url: "https://support.lenovo.com/us/en/solutions/ht104370" },
      ]
    },
    {
      category: "Docking Stations",
      links: [
        { label: "ThinkPad USB-C Dock Gen 2 Setup", url: "https://support.lenovo.com/us/en/solutions/acc100356" },
        { label: "Thunderbolt Dock Setup Guide", url: "https://support.lenovo.com/us/en/solutions/acc500001" },
        { label: "Dock Troubleshooting", url: "https://support.lenovo.com/us/en/solutions/ht511426" },
      ]
    },
    {
      category: "Tools & Resources",
      links: [
        { label: "Lenovo System Update", url: "https://support.lenovo.com/us/en/solutions/migr-4mklm4" },
        { label: "Lenovo Diagnostics", url: "https://pcsupport.lenovo.com/us/en/lenovodiagnostics" },
        { label: "Parts Lookup", url: "https://support.lenovo.com/us/en/partslookup" },
      ]
    },
    {
      category: "Order Management",
      links: [
        { label: "OCM (Order & Configuration Management)", url: "https://orderportal.premier.lenovo.com" },
        { label: "Track My Order", url: "https://www.lenovo.com/us/en/pcctrack" },
      ]
    },
  ];

  return (
    <TabContainer>
      <div className="space-y-6 p-4">

        {/* Quick Links Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LinkIcon className="h-5 w-5 text-primary" />
              Quick Links
            </CardTitle>
            <CardDescription>Helpful resources and support pages</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {quickLinks.map((section) => (
                <div key={section.category} className="space-y-2">
                  <h4 className="font-semibold text-sm text-primary">{section.category}</h4>
                  <ul className="space-y-1.5">
                    {section.links.map((link) => (
                      <li key={link.url}>
                        <a
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-muted-foreground hover:text-primary hover:underline flex items-center gap-1.5 transition-colors"
                        >
                          <ExternalLink className="h-3 w-3" />
                          {link.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Selector Testing Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-primary" />
              Selector Testing
            </CardTitle>
            <CardDescription>Test your CSS selector variables on the active tab</CardDescription>
          </CardHeader>
          <CardContent>
            {selectorVariables.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {selectorVariables.map(variable => (
                  <Button
                    key={variable.id}
                    variant="outline"
                    size="sm"
                    onClick={() => handleTestSelector(variable.selector)}
                    title={`Test: ${variable.selector}`}
                  >
                    {variable.name}
                  </Button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-center text-muted-foreground py-4">
                No selector variables have been created yet.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Credits Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              Credits
            </CardTitle>
            <CardDescription>The team behind Premier Partner</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {users.map((user, index) => (
                <div key={index} className="text-center">
                  {user.isCurrent ? (
                    <div className="relative w-20 h-20 mx-auto mb-3 [transform-style:preserve-3d] hover:[transform:rotateY(360deg)] [transition:transform_1.5s_ease-in-out] group">
                      <div className="absolute -inset-1.5 bg-gradient-to-r from-amber-400 to-yellow-500 rounded-full blur-sm opacity-75 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
                      <img
                        src={user.imageUrl}
                        alt={user.name}
                        className="relative w-full h-full rounded-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="relative w-20 h-20 mx-auto mb-3 [transform-style:preserve-3d] hover:[transform:rotateY(360deg)] [transition:transform_1.5s_ease-in-out]">
                      <img
                        src={user.imageUrl}
                        alt={user.name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    </div>
                  )}
                  <h3 className="text-sm font-semibold">{user.name}</h3>
                  <p className="text-xs text-muted-foreground">{user.role}</p>
                  <p className="text-xs text-muted-foreground/70 mt-0.5">{user.version}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Support Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Coffee className="h-5 w-5 text-primary" />
              Support the Project
            </CardTitle>
            <CardDescription>Get help or show your appreciation</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="font-semibold text-sm mb-2">Contact Me</h4>
              <p className="text-sm text-muted-foreground">
                For questions, feature requests, or bug reports:{" "}
                <a
                  href="https://www.thanson.dev/contact"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline inline-flex items-center gap-1"
                >
                  thanson.dev/contact
                  <ExternalLink className="h-3 w-3" />
                </a>
              </p>
            </div>
            <Separator />
            <div>
              <h4 className="font-semibold text-sm mb-2">Buy Me a Coffee</h4>
              <p className="text-sm text-muted-foreground mb-3">
                If you enjoy using this extension and want to support my work:
              </p>
              <div className="flex items-center gap-4">
                <img src={supportQr} alt="Support QR Code" className="w-24 h-24 rounded border" />
                <a
                  href="https://buymeacoffee.com/thanson"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:opacity-80 transition-opacity"
                >
                  <img src={supportButton} alt="Support Button" className="h-12" />
                </a>
              </div>
            </div>
          </CardContent>
        </Card>

      </div>
    </TabContainer>
  )
}

export default ExtrasTab
