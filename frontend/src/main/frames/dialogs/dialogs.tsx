import React from 'react'
import RegisterFrameDialog from './register/registerDialog'
import UnregisterFrameDialog from './unregister/unregisterDialog'
import RequestOTPDialog from './requestOTP/requestOTPDialog'
import UnreachableDialog from './unreachable/unreachableDialog'
import FrameInfoDialog from './info/frameInfoDialog'

const Dialogs: React.FC = () => {
  return (
    <>
      <RegisterFrameDialog />
      <UnregisterFrameDialog />
      <RequestOTPDialog />
      <UnreachableDialog />
      <FrameInfoDialog />
    </>
  )
}

export default Dialogs
