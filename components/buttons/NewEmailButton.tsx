import React from 'react'
import { Button } from '@/components/ui/button'
import { Analytics } from '@/lib/analytics'

interface EmailProps {
  emailAddress?: string
}

const NewEmailButton = (props: EmailProps) => {
  const anchor = `mailto:${props.emailAddress}`

  const handleClick = () => {
    // Track email copy action when New Email button is clicked
    Analytics.trackEmailCopy('new_email')
  }

  return (
    <Button className="text-lg" disabled={!props?.emailAddress} size='lg'>
      <a href={anchor} onClick={handleClick}>New Email</a>
    </Button>
  )
}

export default NewEmailButton