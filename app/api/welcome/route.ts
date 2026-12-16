import { NextRequest } from 'next/server'
import { signIn } from '@/lib/server'

export const POST = (req: NextRequest) => signIn(req, 'welcome')
