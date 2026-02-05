import React from 'react'
import Notification from '@/components/Notification'

const InitContactEmail = () => {
  return (
    <>
        <span>
            Hi [NAME],
            <br /> <br />
            Thank you for choosing Lenovo Premier Technical Support. 
            In order to resolve the issue on your [PRODUCT], I have created Case # [CASE].
            <br /> <br />
            Machine Type: [MTM]
        </span>
    </>
  )
}

export default InitContactEmail