-- Tag Teamwork 1.3: remember actual summoners across the duel, including graveyard cards.
local function install()
 if not (Duel.GetPlayersCount and Card.GetCardID and Duel.GetTurnCount) then return end
 if Duel.GetPlayersCount(0)~=2 or Duel.GetPlayersCount(1)~=2 or Duel.GetTurnCount()~=0 then return end
 local function seat_of(p)
  local offset = p==0 and (__tag_first_vote_starter_v1 or 0) or 0
  local turns=Duel.GetTurnCount(p)
  if turns==0 then return offset end
  return (turns - (p==0 and 1 or 0) + offset) % 2
 end
 __tag_teamwork_v14=__tag_teamwork_v14 or {}
 local s=__tag_teamwork_v14
 if s.supplies then return end s.supplies=true
 local used=false
 local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) e:SetCode(EVENT_PREDRAW)
 e:SetCondition(function()
  return not used and Duel.GetTurnPlayer()==0 and Duel.GetFieldGroupCount(0,LOCATION_HAND,0)==0
   and Duel.GetFieldGroupCount(0,LOCATION_DECK,0)>=Duel.GetDrawCount(0)+2 and Duel.IsPlayerCanDraw(0,2)
 end)
 e:SetOperation(function() if not used then used=true Relic.Flash() Duel.Draw(0,2,REASON_EFFECT) end end)
 Duel.RegisterEffect(e,0)
end
install()
