import { ApiProperty } from '@nestjs/swagger';
import { PublicQuiz } from '../../service/QuizService';

/** 퀴즈 문항 (정답/해설 미포함). */
export class QuizResponse {
  @ApiProperty()
  id: string;

  @ApiProperty({ example: '투자기초' })
  category: string;

  @ApiProperty()
  question: string;

  @ApiProperty({ type: [String] })
  options: string[];

  @ApiProperty({ example: 'NORMAL', description: 'EASY | NORMAL | HARD' })
  difficulty: string;

  @ApiProperty({ description: '이 유저가 이미 푼 문제인지' })
  solved: boolean;

  constructor(q: PublicQuiz) {
    this.id = q.id;
    this.category = q.category;
    this.question = q.question;
    this.options = q.options;
    this.difficulty = q.difficulty;
    this.solved = q.solved;
  }
}
