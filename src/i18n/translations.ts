export type Locale = 'en' | 'si';

export interface Translations {
  brandName: string;
  navTuner: string;
  navDialogue: string;
  navBands: string;
  navGuide: string;
  shareFreq: string;
  copiedLink: string;
  shareModalTitle: string;
  shareModalDesc: string;
  copyLinkButton: string;
  nativeShareButton: string;
  shareWhatsAppButton: string;
  shareInviteMessage: string;
  shareQrHint: string;
  downloadQrButton: string;
  copyInviteButton: string;
  copiedInvite: string;
  shareDevPreviewNote: string;
  tagline: string;
  frequencyBandLabel: string;
  lockedFrequencyLabel: string;
  alumexLiveButtonLabel: string;
  enterFreqPlaceholder: string;
  tuneButton: string;
  scanNextActive: string;
  returnSharedMain: string;
  noOtherActive: string;
  stepDown: string;
  stepUp: string;
  yourCallsign: string;
  namePlaceholder: string;
  departmentLabel: string;
  departmentPlaceholder: string;
  profilePhotoLabel: string;
  takeAvatarPhoto: string;
  chooseAvatarPhoto: string;
  removeAvatarPhoto: string;
  avatarModalTitle: string;
  saveAvatarPhoto: string;
  saveCallsign: string;
  unlockTalkButton: string;
  identitySaved: string;
  identityRequiredAlert: string;
  checkInBannerTitle: string;
  checkInBannerDesc: string;
  awaitingCheckIn: string;
  lockedMicLabel: string;
  lockedListenTitle: string;
  lockedListenDesc: string;
  goToCheckInButton: string;
  lockedAudioMeterLabel: string;
  voiceModeLabel: string;
  pttMode: string;
  openMicMode: string;
  holdToTalk: string;
  talkingNow: string;
  spacebarHint: string;
  openMicActive: string;
  openMicMuted: string;
  simultaneousHint: string;
  speakingTogetherCount: string;
  enableMic: string;
  micDenied: string;
  micReady: string;
  enableSpeakerAudio: string;
  audioProfile: string;
  fmWarmFilter: string;
  studioClear: string;
  speakerVolume: string;
  muteSpeaker: string;
  unmuteSpeaker: string;
  connectedLabel: string;
  connectingLabel: string;
  reconnectingLabel: string;
  channelRosterTitle: string;
  listenersUnit: string;
  speakingBadge: string;
  youLabel: string;
  listeningState: string;
  emptyRoomHint: string;
  channelChatTitle: string;
  chatPlaceholder: string;
  sendButton: string;
  emptyChatHint: string;
  dialogueTitle: string;
  dialogueSubtitle: string;
  dialogueEmpty: string;
  dialogueSpeakingNow: string;
  dialogueVoiceTurnPrefix: string;
  dialogueSecUnit: string;
  dialoguePhotoLabel: string;
  cameraButton: string;
  cameraModalTitle: string;
  cameraCaptureFrame: string;
  cameraUsePhoneCam: string;
  cameraChooseGallery: string;
  cameraCaptionPlaceholder: string;
  cameraSendPhoto: string;
  cameraRetake: string;
  cameraUnavailableHint: string;
  activeBandsTitle: string;
  activeBandsEmpty: string;
  sharedRoomTitle: string;
  sharedRoomDesc: string;
  tuneAction: string;
  currentlyTuned: string;
  howItWorksTitle: string;
  guideStep1Title: string;
  guideStep1Body: string;
  guideStep2Title: string;
  guideStep2Body: string;
  guideStep3Title: string;
  guideStep3Body: string;
  installAppButton: string;
  installOnIOS: string;
  installGuideTitle: string;
  installGuideIosStep1: string;
  installGuideIosStep2: string;
  installGuideAndroidStep1: string;
  installGuideAndroidStep2: string;
  closeDialog: string;
  offlineNotice: string;
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  en: {
    brandName: 'AirBand FM',
    navTuner: 'Tuner',
    navDialogue: 'Dialogue',
    navBands: 'Shared Band',
    navGuide: 'How It Works',
    shareFreq: 'Share Link',
    copiedLink: 'Link Copied',
    shareModalTitle: 'Share With Friends',
    shareModalDesc:
      'Share this link or scan the QR code to invite committee members and friends. Anyone who opens it joins 98.5 MHz after entering their Name and Department.',
    copyLinkButton: 'Copy Link',
    nativeShareButton: 'Share App',
    shareWhatsAppButton: 'Send via WhatsApp',
    shareInviteMessage:
      'Join ALUMEX Get Together Committee Members Live Talk — open the link and enter your Name & Department to speak and listen on',
    shareQrHint: 'Friends can scan this QR code with their phone camera to join instantly.',
    downloadQrButton: 'Download QR',
    copyInviteButton: 'Copy Invite Message',
    copiedInvite: 'Invite Copied',
    shareDevPreviewNote:
      'Make sure you click Share / Deploy in AI Studio first so this public link is active for everyone.',
    tagline: 'All connected on 98.5 MHz — enter your Name and Department to talk together.',
    frequencyBandLabel: 'Fixed FM Channel · Locked',
    lockedFrequencyLabel: 'Locked · Cannot be changed',
    alumexLiveButtonLabel: 'Alumex Live — Click to talk or check in',
    enterFreqPlaceholder: 'e.g. 98.5',
    tuneButton: 'Tune',
    scanNextActive: 'Scan Active',
    returnSharedMain: 'Join 98.5 Shared',
    noOtherActive: 'No other active channel',
    stepDown: 'Step down 0.1 MHz',
    stepUp: 'Step up 0.1 MHz',
    yourCallsign: 'Your Name',
    namePlaceholder: 'e.g. Kasun Perera',
    departmentLabel: 'Department',
    departmentPlaceholder: 'e.g. Operations / Engineering',
    profilePhotoLabel: 'Profile Picture',
    takeAvatarPhoto: 'Camera',
    chooseAvatarPhoto: 'Gallery',
    removeAvatarPhoto: 'Remove',
    avatarModalTitle: 'Set Your Profile Picture',
    saveAvatarPhoto: 'Save Profile Picture',
    saveCallsign: 'Save',
    unlockTalkButton: 'Save & Join to Speak & Listen',
    identitySaved: 'Verified · Speaking & listening active',
    identityRequiredAlert: 'Please enter both your Name and Department to unlock speaking and listening.',
    checkInBannerTitle: 'Member Check-In Required to Speak & Listen',
    checkInBannerDesc: 'Enter your Name and Department below before speaking or listening to live audio and dialogue.',
    awaitingCheckIn: 'Awaiting Check-In',
    lockedMicLabel: 'Enter Name & Department Above to Speak & Listen',
    lockedListenTitle: 'Speaking & Listening Locked',
    lockedListenDesc: 'Enter your Name and Department in Member Check-In to hear live audio, see who is connected, and join the conversation.',
    goToCheckInButton: 'Enter Name & Department',
    lockedAudioMeterLabel: 'LOCKED',
    voiceModeLabel: 'Talk Mode',
    pttMode: 'Push-to-Talk',
    openMicMode: 'Group Talk (All)',
    holdToTalk: 'Hold to Talk',
    talkingNow: 'On Air · Speaking',
    spacebarHint: 'Hold button or Spacebar to transmit voice',
    openMicActive: 'Mic Live · Talking Together (Click to Mute)',
    openMicMuted: 'Join Group Talk (Everyone Speaks Together)',
    simultaneousHint: 'Everyone on this frequency can speak and hear each other simultaneously.',
    speakingTogetherCount: 'speaking live now',
    enableMic: 'Allow Microphone to Talk',
    micDenied: 'Microphone permission blocked. Allow mic access in browser settings to speak.',
    micReady: 'Microphone ready for simultaneous group voice',
    enableSpeakerAudio: 'Tap Here to Hear Live Audio',
    audioProfile: 'Sound Profile',
    fmWarmFilter: 'FM Radio',
    studioClear: 'Studio Clear',
    speakerVolume: 'Volume',
    muteSpeaker: 'Mute speaker',
    unmuteSpeaker: 'Unmute speaker',
    connectedLabel: 'Live',
    connectingLabel: 'Connecting',
    reconnectingLabel: 'Reconnecting',
    channelRosterTitle: 'Connected on This Frequency',
    listenersUnit: 'connected',
    speakingBadge: 'SPEAKING',
    youLabel: 'You',
    listeningState: 'Listening',
    emptyRoomHint: 'You are first on 98.5 MHz. Share the link so everyone joins the same frequency.',
    channelChatTitle: 'Quick Dispatch & Photos',
    chatPlaceholder: 'Send a message to everyone on this frequency...',
    sendButton: 'Send',
    emptyChatHint: 'No messages on this frequency yet.',
    dialogueTitle: 'Live Conversation Dialogue',
    dialogueSubtitle: 'Every spoken turn, reply, and camera photo on this frequency appears here in dialogue format.',
    dialogueEmpty: 'Conversations on this frequency will appear here as a live dialogue once members speak, write, or share a photo.',
    dialogueSpeakingNow: 'Speaking live...',
    dialogueVoiceTurnPrefix: 'Spoke live on voice',
    dialogueSecUnit: 's',
    dialoguePhotoLabel: 'Shared Photo',
    cameraButton: 'Camera',
    cameraModalTitle: 'Add Photo via Camera',
    cameraCaptureFrame: 'Capture Photo',
    cameraUsePhoneCam: 'Phone Camera',
    cameraChooseGallery: 'Choose Image',
    cameraCaptionPlaceholder: 'Add a short note with this photo (optional)...',
    cameraSendPhoto: 'Send Photo to Dialogue',
    cameraRetake: 'Retake',
    cameraUnavailableHint: 'Live camera preview unavailable here — use Phone Camera or Choose Image below.',
    activeBandsTitle: 'Live Active Frequencies',
    activeBandsEmpty: 'No other frequencies currently have active users.',
    sharedRoomTitle: 'Main Shared FM Frequency (98.5 MHz)',
    sharedRoomDesc:
      'Everyone who opens AirBand FM automatically connects to 98.5 MHz so the whole group can talk together at the same time.',
    tuneAction: 'Join Channel',
    currentlyTuned: 'Connected',
    howItWorksTitle: 'How Simultaneous Group FM Works',
    guideStep1Title: '1. Name & Department',
    guideStep1Body: 'Every participant enters their Name and Department before speaking so the team stays identified.',
    guideStep2Title: '2. Live Dialogue Transcript',
    guideStep2Body: 'Spoken conversations, messages, and camera photos appear below in a clear dialogue script.',
    guideStep3Title: '3. Instant Camera Sharing',
    guideStep3Body: 'Tap the Camera button anytime to snap a photo or attach an image directly into the conversation.',
    installAppButton: 'Install Phone App',
    installOnIOS: 'Install on iPhone',
    installGuideTitle: 'Install AirBand FM on Your Phone',
    installGuideIosStep1: '1. Tap the Share button at the bottom of Safari.',
    installGuideIosStep2: '2. Scroll down and tap "Add to Home Screen", then tap Add.',
    installGuideAndroidStep1: '1. Open this link in Chrome on Android and tap the ⋮ menu in the top-right corner.',
    installGuideAndroidStep2: '2. Tap "Install app" or "Add to Home screen" to place AirBand FM on your phone.',
    closeDialog: 'Done',
    offlineNotice: 'Offline mode — waiting for internet connection to resume live voice.',
  },
  si: {
    brandName: 'AirBand FM',
    navTuner: 'ටියුනරය',
    navDialogue: 'දෙබස් පුවරුව',
    navBands: 'පොදු නාලිකාව',
    navGuide: 'භාවිතය',
    shareFreq: 'ලින්ක් බෙදන්න',
    copiedLink: 'පිටපත් විය',
    shareModalTitle: 'මිතුරන් සමඟ Share කරන්න',
    shareModalDesc:
      'මෙම ලින්ක් එක WhatsApp හරහා මිතුරන්ට යවන්න, Copy කරන්න හෝ පහත QR කේතය Scan කර සම්බන්ධ වීමට දෙන්න. විවෘත කරන සැමට නම සහ අංශය ඇතුළත් කර සජීවීව එක්විය හැක.',
    copyLinkButton: 'ලින්ක් Copy',
    nativeShareButton: 'දුරකථනයෙන් Share',
    shareWhatsAppButton: 'WhatsApp වෙත යවන්න',
    shareInviteMessage:
      'ALUMEX Get Together Committee Members Live Talk වෙත එක්වන්න — පහත ලින්ක් එක විවෘත කර ඔබේ නම සහ Department එක ඇතුළත් කර සජීවීව සම්බන්ධ වන්න',
    shareQrHint: 'මිතුරන්ගේ දුරකථන කැමරාවෙන් මෙම QR කේතය Scan කර ක්ෂණිකව එක්විය හැක.',
    downloadQrButton: 'QR බාගන්න',
    copyInviteButton: 'ආරාධනා පණිවිඩය Copy',
    copiedInvite: 'පණිවිඩය පිටපත් විය',
    shareDevPreviewNote:
      'සටහන: මිතුරන්ට මෙම පොදු ලින්ක් එක විවෘත කිරීමට, පළමුව AI Studio හි ඉහළ ඇති Share / Deploy බොත්තම ඔබා Publish කරන්න.',
    tagline: 'සම්බන්ධ වන සැමට තම නම සහ අංශය ඇතුළත් කර 98.5 MHz හි එකවර කතා කළ හැක.',
    frequencyBandLabel: 'ස්ථාවර FM නාලිකාව · අගුළු දමා ඇත',
    lockedFrequencyLabel: 'වෙනස් කළ නොහැක (Locked)',
    alumexLiveButtonLabel: 'Alumex Live — සජීවීව කතා කිරීමට ඔබන්න',
    enterFreqPlaceholder: 'උදා: 98.5',
    tuneButton: 'යොදන්න',
    scanNextActive: 'සක්‍රීය සොයන්න',
    returnSharedMain: '98.5 පොදු නාලිකාවට',
    noOtherActive: 'වෙනත් සක්‍රීය නාලිකා නැත',
    stepDown: '0.1 MHz අඩු කරන්න',
    stepUp: '0.1 MHz වැඩි කරන්න',
    yourCallsign: 'ඔබේ නම',
    namePlaceholder: 'උදා: කසුන් පෙරේරා',
    departmentLabel: 'අංශය (Department)',
    departmentPlaceholder: 'උදා: මෙහෙයුම් / Engineering',
    profilePhotoLabel: 'පැතිකඩ ඡායාරූපය (Profile Picture)',
    takeAvatarPhoto: 'කැමරාව',
    chooseAvatarPhoto: 'ගැලරිය',
    removeAvatarPhoto: 'ඉවත් කරන්න',
    avatarModalTitle: 'ඔබේ Profile Picture එක එක් කරන්න',
    saveAvatarPhoto: 'Profile Picture සුරකින්න',
    saveCallsign: 'සුරකින්න',
    unlockTalkButton: 'ඇතුළත් කර සවන්දීමට හා කතා කිරීමට පිවිසෙන්න',
    identitySaved: 'තහවුරුයි · කතා කිරීම සහ සවන්දීම සක්‍රීයයි',
    identityRequiredAlert: 'කතා කිරීමට හෝ සවන්දීමට පෙර ඔබේ නම සහ අංශය (Department) ඇතුළත් කරන්න.',
    checkInBannerTitle: 'කතා කිරීමට සහ සවන්දීමට පෙර ඔබේ නම සහ අංශය ඇතුළත් කරන්න',
    checkInBannerDesc: 'සජීවී හඬට සවන්දීමට, කතා කිරීමට සහ දෙබස් බැලීමට පෙර ඔබේ නම සහ Department එක ඇතුළත් කර සුරකින්න.',
    awaitingCheckIn: 'නම/අංශය අවශ්‍යයි',
    lockedMicLabel: 'කතා කිරීමට සහ සවන්දීමට පළමුව නම සහ අංශය ඇතුළත් කරන්න',
    lockedListenTitle: 'කතා කිරීම සහ සවන්දීම අගුළු දමා ඇත',
    lockedListenDesc: 'සජීවී හඬට සවන්දීමට, සම්බන්ධ පිරිස බැලීමට සහ දෙබස් වලට එක්වීමට පළමුව ඔබේ නම සහ අංශය ඇතුළත් කරන්න.',
    goToCheckInButton: 'නම සහ අංශය ඇතුළත් කරන්න',
    lockedAudioMeterLabel: 'අගුළු දමා ඇත',
    voiceModeLabel: 'කතා කිරීමේ ක්‍රමය',
    pttMode: 'ඔබාගෙන කතා',
    openMicMode: 'සැමට එකවර කතා',
    holdToTalk: 'ඔබාගෙන කතා කරන්න',
    talkingNow: 'සජීවීව කතා කරයි',
    spacebarHint: 'බොත්තම හෝ Spacebar ඔබාගෙන කතා කරන්න',
    openMicActive: 'මයික් සක්‍රීයයි · සැමට ඇසේ (නිහඬ කරන්න)',
    openMicMuted: 'කතාබහට එක්වන්න (සැමට එකවර කතා කළ හැක)',
    simultaneousHint: 'මෙම සංඛ්‍යාතයේ සිටින සියලු දෙනාටම එකම වේලාවේ කතා කිරීමට සහ ඇසීමට හැක.',
    speakingTogetherCount: 'දෙනෙක් දැන් එකවර කතා කරයි',
    enableMic: 'කතා කිරීමට මයික්‍රෆෝනය සක්‍රීය කරන්න',
    micDenied: 'මයික්‍රෆෝන අවසරය අවහිර කර ඇත. බ්‍රව්සර් සැකසුම් වලින් අවසර දෙන්න.',
    micReady: 'සියලු දෙනා සමඟ එකවර කතා කිරීමට සූදානම්',
    enableSpeakerAudio: 'සජීවී හඬ ඇසීමට මෙතන ඔබන්න (Tap for Sound)',
    audioProfile: 'ශබ්ද රටාව',
    fmWarmFilter: 'FM රේඩියෝ',
    studioClear: 'පැහැදිලි හඬ',
    speakerVolume: 'ශබ්දය',
    muteSpeaker: 'ශබ්දය වසන්න',
    unmuteSpeaker: 'ශබ්දය අරින්න',
    connectedLabel: 'සජීවීයි',
    connectingLabel: 'සම්බන්ධ වේ',
    reconnectingLabel: 'නැවත සම්බන්ධ වේ',
    channelRosterTitle: 'මෙම සංඛ්‍යාතයේ සිටින පිරිස',
    listenersUnit: 'සම්බන්ධයි',
    speakingBadge: 'කතා කරයි',
    youLabel: 'ඔබ',
    listeningState: 'සවන් දෙයි',
    emptyRoomHint: '98.5 MHz හි පළමුවැන්නා ඔබයි. මිතුරන්ට සම්බන්ධ වීමට ලින්ක් එක යවන්න.',
    channelChatTitle: 'කෙටි පණිවිඩ සහ පින්තූර',
    chatPlaceholder: 'මෙම සංඛ්‍යාතයේ සිටින සැමට පණිවිඩයක් යවන්න...',
    sendButton: 'යවන්න',
    emptyChatHint: 'මෙම සංඛ්‍යාතයේ තවම පණිවිඩ නොමැත.',
    dialogueTitle: 'සජීවී දෙබස් සංග්‍රහය (Live Dialogue)',
    dialogueSubtitle: 'මෙම නාලිකාවේ සියලුම හඬ කතාබහ, පණිවිඩ සහ කැමරා පින්තූර දෙබස් ආකාරයෙන් පහතින් පෙන්වයි.',
    dialogueEmpty: 'සාමාජිකයන් කතා කරන, ලියන හෝ පින්තූර එවන විට සියලු දෙබස් මෙහි සජීවීව පෙළගැසේ.',
    dialogueSpeakingNow: 'දැන් කතා කරමින්...',
    dialogueVoiceTurnPrefix: 'සජීවීව හඬින් කතා කළේය',
    dialogueSecUnit: 'තත්.',
    dialoguePhotoLabel: 'පින්තූරයක් එවීය',
    cameraButton: 'කැමරාව',
    cameraModalTitle: 'කැමරාවෙන් පින්තූරයක් ඇතුළත් කරන්න',
    cameraCaptureFrame: 'ඡායාරූපය ගන්න',
    cameraUsePhoneCam: 'දුරකථන කැමරාව',
    cameraChooseGallery: 'ගැලරියෙන් තෝරන්න',
    cameraCaptionPlaceholder: 'පින්තූරය සඳහා කෙටි විස්තරයක් (අත්‍යවශ්‍ය නැත)...',
    cameraSendPhoto: 'දෙබස් වෙත පින්තූරය යවන්න',
    cameraRetake: 'නැවත ගන්න',
    cameraUnavailableHint: 'මෙහි සජීවී කැමරාව විවෘත කළ නොහැක — පහත දුරකථන කැමරාව හෝ ගැලරිය භාවිතා කරන්න.',
    activeBandsTitle: 'දැනට සක්‍රීය සංඛ්‍යාත',
    activeBandsEmpty: 'වෙනත් සංඛ්‍යාත වල දැනට පිරිස් නොමැත.',
    sharedRoomTitle: 'ප්‍රධාන පොදු FM නාලිකාව (98.5 MHz)',
    sharedRoomDesc:
      'මෙම වෙබ් ඇප් එක විවෘත කරන සියලු දෙනාම ස්වයංක්‍රීයව 98.5 MHz පොදු නාලිකාවට සම්බන්ධ වන බැවින් සැමට එකවර කතා කළ හැක.',
    tuneAction: 'එක්වන්න',
    currentlyTuned: 'සම්බන්ධයි',
    howItWorksTitle: 'සැමට එකවර FM කතාබහ භාවිතා කරන අයුරු',
    guideStep1Title: '1. නම සහ අංශය ඇතුළත් කිරීම',
    guideStep1Body: 'සෑම සාමාජිකයෙකුම කතා කිරීමට පෙර තම නම සහ අංශය (Department) ඇතුළත් කළ යුතුය.',
    guideStep2Title: '2. සජීවී දෙබස් පුවරුව',
    guideStep2Body: 'සියලුම හඬ කතාබහ, පණිවිඩ සහ පින්තූර පහත දෙබස් ආකාරයෙන් පැහැදිලිව දිස්වේ.',
    guideStep3Title: '3. කැමරාවෙන් පින්තූර එවීම',
    guideStep3Body: 'ඕනෑම අවස්ථාවක කැමරා බොත්තම ඔබා ඡායාරූපයක් ගෙන දෙබසට එක් කළ හැක.',
    installAppButton: 'දුරකථනයට Install කරන්න',
    installOnIOS: 'iPhone වෙත Install කරන්න',
    installGuideTitle: 'ඔබේ දුරකථනයට AirBand FM ඇප් එක දාගන්න',
    installGuideIosStep1: '1. Safari බ්‍රව්සරයේ පහළ ඇති Share බොත්තම ඔබන්න.',
    installGuideIosStep2: '2. පහළට ගොස් "Add to Home Screen" තෝරා Add ඔබන්න.',
    installGuideAndroidStep1: '1. Android Chrome හි ඉහළ දකුණු කෙළවරේ ඇති ⋮ මෙනුව ඔබන්න.',
    installGuideAndroidStep2: '2. "Install app" හෝ "Add to Home screen" තෝරා දුරකථනයට ස්ථාපනය කරගන්න.',
    closeDialog: 'හරි',
    offlineNotice: 'අන්තර්ජාල සබඳතාව විසන්ධි වී ඇත — නැවත සම්බන්ධ වන තෙක් රැඳී සිටින්න.',
  },
};
