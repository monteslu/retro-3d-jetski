.segment "FIXED"
px=0
py=1
clock=2
pad=3
direction=4
dive=5
age=6
rx=7
ry=8
ptr=9
count=11
base=12
xpos=13
ypos=14
wave=15
flight=16
flipped=17
row=18
temp=19
old=20
tone=21
screen=25
stroke=26
wakeX=27
wakeY=28
trail=29
trailX=30
trailY=31
echo=32
echoX=33
echoY=34
sink=38
bodyBank=39
bodyPage=40
gap=41
pilot=42
waterline=43
pace=44
bearingPtr=45
palette:
.byte $11,$21,$31,$30, $11,$21,$3c,$30, $11,$0b,$21,$2a, $11,$21,$16,$30
.byte $11,$0f,$16,$30, $11,$0f,$28,$30, $11,$11,$31,$30, $11,$01,$11,$31
reset:
 sei
 cld
 ldx #255
 txs
 inx
 stx $2000
 stx $2001
 stx $4010
 lda #$40
 sta $4017
 jsr wait
 jsr wait
 lda #3
 sta $5100
 sta $5101
 lda #$86
 sta $5115
 lda #$be
 sta $5116
 lda #$bf
 sta $5117
 lda #1
 sta $5104
 lda #0
 sta $5105
 lda #2
 sta $5102
 lda #1
 sta $5103
 lda #0
 sta $5113
 sta $2000
 lda #$3f
 sta $2006
 stx $2006
: lda palette,x
 sta $2007
 inx
 cpx #32
 bne :-
 lda #$20
 sta $2006
 lda #0
 sta $2006
 ldx #4
: sta $2007
 clc
 adc #1
 bne :-
 dex
 bne :-
 lda #$55
 sta $5105
 lda #$20
 sta $2006
 lda #0
 sta $2006
 ldx #4
: sta $2007
 clc
 adc #1
 bne :-
 dex
 bne :-
 lda #$0d
 sta $4015
 lda #0
 tax
: sta 0,x
 inx
 bne :-
 jsr init
 lda #0
 sta $5120
 lda #1
 sta $5121
 lda #2
 sta $5122
 lda #3
 sta $5123
 lda #0
 sta $2005
 sta $2005
 lda #$1e
 sta $2001
loop:
 lda #1
 sta $4016
 lsr
 sta $4016
 ldx #8
: lda $4016
 lsr
 rol pad
 dex
 bne :-
 lda pad
 and #3
 tax
 lda dirs,x
 sta buttons
 lda pad
 and #$c8
 beq :+
 lda buttons
 ora #16
 sta buttons
: lda hits
 pha
 jsr tick
 jsr follow
 pla
 cmp hits
 beq :+
 lda #$82
 sta $4000
 lda #$97
 sta $4002
 lda #$18
 sta $4003
: jsr sound
 lda #255
 .repeat 64,j
 sta $200+4*j
 .endrepeat
 lda hull
 sec
 sbc #12
 sta xpos
 lda frame
 and #7
 asl
 asl
 sta base
 asl
 clc
 adc base
 sta base
 .repeat 12,j
 lda xpos
 clc
 adc #(j .mod 3)*8
 sta $203+j*4
 lda swY
 clc
 adc #16+(j/3)*8
 sta $200+j*4
 lda base
 clc
 adc #j
 sta $201+j*4
 lda #0
 sta $202+j*4
 .endrepeat
 lda result
 beq :+
 jmp score
:
 lda swAge
 lsr
 lsr
 lsr
 tax
 lda depthY,x
 sta ypos
 lda swell
 and #1
 asl
 asl
 asl
 ora #128
 sta base
 lda kind
 bne :+
 jsr kicker
 jmp effects
: lda post
 sec
 sbc #8
 sta xpos
 ldx #48
 jsr pole
 ldx kind
 lda post
 clc
 adc pointerSide,x
 sta $297
 lda ypos
 clc
 adc #20
 sta $294
 lda #254
 sta $295
 lda #0
 ldy kind
 cpy #2
 bne :+
 lda #$40
: sta $296
effects:
 jsr spray
 jsr rival
 jsr impact
score:
 lda lapNo
 cmp #3
 bcc :+
 lda #2
: clc
 adc #193
 sta $2d1
 lda #209
 sta $2d5
 lda #195
 sta $2d9
 .repeat 3,j
 lda #12
 sta $2d0+4*j
 lda #1
 sta $2d2+4*j
 lda #216+8*j
 sta $2d3+4*j
 .endrepeat
 ldx hits
 lda tens,x
 sta $271
 lda units,x
 sta $275
 lda #209
 sta $279
 lda #192
 sta $27d
 lda #201
 sta $281
 lda result
 beq :+
 ldx #0
 lda gap
 cmp #9
 bcs @lost
 lda hits
 cmp #9
 bcs @won
@lost:
 ldx #5
@won:
 .repeat 5,j
 lda verdict+j,x
 sta $271+4*j
 .endrepeat
: .repeat 5,j
 lda #12
 sta $270+4*j
 lda #0
 sta $272+4*j
 lda #12+8*j
 sta $273+4*j
 .endrepeat
 jsr wait
 lda #0
 sta $2003
 lda #2
 sta $4014
 ldx wave
 lda #0
 sta $5130
 lda swell
 lsr
 clc
 adc #4
 sta $5122
 ldx pan
 lda quadrant,x
 sta $5130
 lda bearingBank,x
 sta $5115
 lda wave
 lsr
 lsr
 lsr
 ora #128
 sta $5114
 lda wave
 and #7
 asl
 asl
 ora #128
 sta ptr+1
 lda #0
 sta ptr
 ldy #0
 sta bearingPtr
 lda bearingPage,x
 sta bearingPtr+1
: lda (bearingPtr),y
 sta $5c00,y
 iny
 bne :-
 inc ptr+1
 .repeat 3,i
: lda (ptr),y
 sta $5d00+i*256,y
 iny
 .if i=2
 cpy #192
 .endif
 bne :-
 inc ptr+1
 .endrepeat
 inc clock
 lda clock
 and #3
 bne :+
 inc wave
 lda wave
 cmp #12
 bcc :+
 lda #0
 sta wave
: jmp loop
; Map tail stores one signed swell sample per four horizontal pixels.
; Read the previous displayed phase before switching banks.
follow:
 lda ptr+1
 bne :+
 lda #144
 sta swY
 jmp @flat
:
 dec ptr+1
 lda hull
 lsr
 lsr
 ora #192
 tay
 lda (ptr),y
 sec
 sbc #8
 sta temp
 clc
 adc #186
 sta waterline
 lda temp
 clc
 adc #144
 ldx swDir
 beq :+
 lda #144
 sec
 sbc jumpArc,x
: sta swY
@flat:
 lda power
 bne @race
 lda #40
 sta gap
 lda #92
 sta pilot
 rts
@race:
 lda result
 bne @done
 ; Relative race distance. The other ski runs 5.25 units per tick.
 lda clock
 and #3
 bne :+
 lda gap
 cmp #222
 bcs :+
 inc gap
: lda power
 cmp #5
 beq @steer
 bcc @slow
 lda gap
 beq @steer
 dec gap
 bne @steer
@slow:
 lda gap
 cmp #222
 bcs @steer
 inc gap
@steer:
 lda ringX
 clc
 adc turn
 sta temp
 lda pilot
 cmp temp
 beq @done
 bcc @right
 dec pilot
 rts
@right:
 inc pilot
@done:
 rts
rival:
 lda gap
 cmp #8
 bcs :+
 rts
:
 lsr
 lsr
 lsr
 lsr
 lsr
 tax
 lda boats,x
 sta base
 lda pilot
 sec
 sbc swX
 clc
 adc hull
 sec
 sbc #8
 sta xpos
 lda gap
 lsr
 sta temp
 lda #153
 sec
 sbc temp
 sta ypos
 .repeat 6,j
 lda xpos
 clc
 adc #(j .mod 2)*8
 sta $2bb+4*j
 lda ypos
 clc
 adc #(j/2)*8
 sta $2b8+4*j
 lda base
 clc
 adc #j
 sta $2b9+4*j
 lda #3
 sta $2ba+4*j
 .endrepeat
@hidden:
 rts
boats: .byte 236,230,224,120,114,108,102,96
kicker:
 lda post
 sec
 sbc #24
 sta xpos
 lda swell
 and #1
 beq :+
 lda #18
: clc
 adc #144
 sta base
 ldy #0
 ldx #48
@part:
 lda dockX,y
 clc
 adc xpos
 sta $203,x
 lda dockY,y
 clc
 adc ypos
 sta $200,x
 tya
 clc
 adc base
 sta $201,x
 lda #0
 sta $202,x
 inx
 inx
 inx
 inx
 cpx #112
 bne :+
 ldx #160
: iny
 cpy #18
 bne @part
 rts
dockX: .byte 0,8,16,24,32,40,0,8,16,24,32,40,0,8,16,24,32,40
dockY: .byte 17,17,17,17,17,17,25,25,25,25,25,25,33,33,33,33,33,33
depthY: .byte 39,40,41,42,43,44,45,46,47,48,50,52,54,56,58,60,62,65,68,71,75,79,83,88,93,99,106,113,121,130,140,151
spray:
 ldx gate
 lda course+1,x
 ldy lapNo
 cpy #1
 bne :+
 lda #160
 sec
 sbc course+1,x
: sec
 sbc swX
 cmp #128
 ror
 cmp #128
 ror
 clc
 adc hull
 clc
 adc farX
 sec
 sbc #12
 sta $287
 clc
 adc #16
 sta $28b
 lda hull
 clc
 adc aheadX
 sta $2ab
 lda #79
 sta $2a8
 lda #214
 sta $2a9
 lda #1
 sta $2aa
 lda swell
 lsr
 clc
 adc #65
 sta $284
 sta $288
 lda #214
 sta $285
 sta $289
 lda #1
 sta $286
 lda #0
 sta $28a
@foam:
 lda swDir
 beq @water
 lda hull
 sec
 sbc #4
 sta $2b7
 lda #223
 sta $2b5
 lda #3
 sta $2b6
 lda waterline
 sta $2b4
 rts
@water:
 lda power
 beq @end
 lda hull
 sec
 sbc #16
 sta $28f
 clc
 adc #24
 sta $293
 lda swY
 clc
 adc #46
 sta $28c
 sta $290
 lda clock
 lsr
 and #7
 clc
 adc #215
 sta $28d
 sta $291
 lda #$42
 sta $28e
 lda #2
 sta $292
@end:
 rts
pole:
 ldy #0
@next:
 tya
 and #1
 asl
 asl
 asl
 clc
 adc xpos
 sta $203,x
 tya
 and #6
 asl
 asl
 clc
 adc ypos
 sta $200,x
 tya
 clc
 adc base
 sta $201,x
 lda kind
 and #1
 sta $202,x
 inx
 inx
 inx
 inx
 iny
 cpy #8
 bne @next
 rts
impact:
 ldx impactAge
 bne :+
 rts
: lda impactSpread,x
 sta temp
 lda landingY
 sec
 sbc impactRise,x
 sta row
 ; The two fans break into droplets. Their origin stays on the water.
 .repeat 4,j
 lda landingX
 sec
 sbc temp
 sbc #6
 sta $2df+j*8
 lda landingX
 clc
 adc temp
 sta $2e3+j*8
 lda row
 sta $2dc+j*8
 clc
 adc #(j .mod 3)+1
 sta $2e0+j*8
 txa
 lsr
 and #7
 clc
 adc #242
 .if j=0
 txa
 and #3
 clc
 adc #250
 .endif
 sta $2dd+j*8
 sta $2e1+j*8
 lda #2
 sta $2de+j*8
 lda #$42
 sta $2e2+j*8
 lda temp
 sec
 sbc #4
 bcs :+
 lda #3
: sta temp
 lda row
 clc
 adc #7
 sta row
 .endrepeat
 rts
pointerSide: .byte 0,6,242
dirs:.byte 0,2,8,0
tens:.byte 192,192,192,192,192,192,192,192,192,192,193,193,193
units:.byte 192,193,194,195,196,197,198,199,200,201,192,193,194
verdict:.byte 202,203,204,255,255,205,206,207,208,255
wait:
 bit $2002
 bpl wait
 rts
sound:
 lda clock
 and #15
 bne @done
 inc tone
 lda tone
 and #31
 tax
 lda notes,x
 beq @done
 sta $400a
 lda #$a5
 sta $4008
 lda #$19
 sta $400b
@done: rts
notes: .byte 169,0,126,0,84,0,95,106,126,0,0,142,169,0,0,0
.byte 190,0,142,0,106,0,126,142,169,0,0,190,213,0,0,0
.segment "VECTORS"
.word reset,reset,reset
