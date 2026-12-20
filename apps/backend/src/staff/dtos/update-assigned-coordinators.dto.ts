import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsInt,
  IsPositive,
  ValidateIf,
} from 'class-validator';
import { AtLeastOneValue } from '../../volunteers/dtos/validators/at-least-one-value.validator';

@AtLeastOneValue<UpdateAssignedCoordinatorsDto>(['added', 'removed'])
export class UpdateAssignedCoordinatorsDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsInt({ each: true })
  @IsPositive({ each: true })
  added?: number[];

  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsInt({ each: true })
  @IsPositive({ each: true })
  removed?: number[];
}
