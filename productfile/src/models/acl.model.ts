import {Entity, model, property} from '@loopback/repository';

@model({settings: {strict: false}})
export class Acl extends Entity {
  @property({
    type: 'number',
    id: true,
    generated: true,
  })
  id?: number;

  @property({
    type: 'string',
    required: true,
  })
  accesstype: string;

  @property({
    type: 'string',
    required: true,
  })
  principletype: string;

  @property({
    type: 'string',
    required: true,
  })
  principleid: string;

  @property({
    type: 'string',
    required: true,
  })
  permission: string;

  @property({
    type: 'string',
    required: true,
  })
  property: string;

  
  [prop: string]: any;

  constructor(data?: Partial<Acl>) {
    super(data);
  }
}

export interface AclRelations {
}

export type AclWithRelations = Acl & AclRelations;
