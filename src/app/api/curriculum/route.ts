import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { Curriculum } from '@/types';

const CURRICULUM_FILE = path.join(process.cwd(), 'src/data/curriculum.json');

function readCurriculum(): Curriculum {
  const data = fs.readFileSync(CURRICULUM_FILE, 'utf8');
  return JSON.parse(data);
}

function writeCurriculum(data: Curriculum) {
  fs.writeFileSync(CURRICULUM_FILE, JSON.stringify(data, null, 2));
}

export async function GET() {
  try {
    const curriculum = readCurriculum();
    return NextResponse.json(curriculum);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to read curriculum' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const newCurriculum = await request.json();
    writeCurriculum(newCurriculum);
    return NextResponse.json({ message: 'Curriculum updated successfully' });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update curriculum' }, { status: 500 });
  }
}
